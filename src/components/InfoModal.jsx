import React from 'react';
import { X } from 'lucide-react';

export default function InfoModal({ onClose }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-2xl max-w-sm w-full border border-zinc-200 dark:border-zinc-700 animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center p-4 border-b border-zinc-200 dark:border-zinc-700">
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Pourquoi l'Accessibilité ?</h2>
                    <button onClick={onClose} className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full transition-colors">
                        <X size={20} className="text-zinc-500 dark:text-zinc-400" />
                    </button>
                </div>
                <div className="p-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
                    <p>
                        L'accessibilité web (A11y) est essentielle pour garantir que le web est utilisable par tous, sans discrimination.
                    </p>
                    <ul className="list-disc pl-4 space-y-1">
                        <li><strong>Images (Alt)</strong> : Permet aux lecteurs d'écran de décrire l'image.</li>
                        <li><strong>Structure (Titres)</strong> : Aide à la navigation et à la compréhension de la page.</li>
                        <li><strong>Contraste</strong> : Assure la lisibilité pour les malvoyants ou en plein soleil.</li>
                    </ul>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-2 italic">
                        "Le web doit être ouvert et accessible à tous."
                    </p>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-b-xl border-t border-zinc-200 dark:border-zinc-700 text-center">
                    <button
                        onClick={onClose}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                        Compris
                    </button>
                </div>
            </div>
        </div>
    );
}
