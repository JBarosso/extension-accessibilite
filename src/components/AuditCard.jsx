import React from 'react';
import { AlertCircle, Eye, Heading, Image as ImageIcon, Info } from 'lucide-react';

export default function AuditCard({ issue, onHighlight }) {
    const getIcon = (cat) => {
        switch (cat) {
            case 'Image': return <ImageIcon size={16} />;
            case 'Structure': return <Heading size={16} />;
            case 'Contrast': return <Eye size={16} />;
            default: return <AlertCircle size={16} />;
        }
    };

    return (
        <div
            onClick={() => onHighlight(issue.selector)}
            className="group relative flex flex-col gap-2 p-3 bg-white dark:bg-zinc-800 border-l-4 border-red-500 rounded-r-lg shadow-sm hover:shadow-md transition-all cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-700/50 active:scale-[0.98]"
        >
            <div className="flex items-center justify-between text-red-500 dark:text-red-400">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    {getIcon(issue.category)}
                    <span>{issue.category}</span>
                </div>
                <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity bg-red-100 dark:bg-red-900/30 px-2 py-0.5 rounded text-red-600 dark:text-red-300">
                    Highlight
                </span>
            </div>
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {issue.message}
            </p>
            <div className="flex items-center justify-between gap-2 mt-1">
                <div className="text-xs text-zinc-400 dark:text-zinc-500 font-mono truncate bg-zinc-100 dark:bg-zinc-900 px-2 py-1 rounded flex-1">
                    {issue.selector}
                </div>
                {issue.learnMore && (
                    <a
                        href={issue.learnMore}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        title="En savoir plus (Ouvre un nouvel onglet)"
                        className="p-1 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                    >
                        <Info size={14} />
                    </a>
                )}
            </div>
        </div>
    );
}
