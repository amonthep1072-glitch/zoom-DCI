import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const isSuccess = type === "success";

  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl border transition-all duration-300 transform translate-y-0 opacity-100 animate-slide-in
      ${isSuccess 
        ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
        : "bg-rose-50 border-rose-200 text-rose-800"
      }`}
    >
      <div className="flex-shrink-0">
        {isSuccess ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        ) : (
          <AlertCircle className="w-5 h-5 text-rose-600" />
        )}
      </div>
      <p className="font-kanit text-sm font-medium pr-2">{message}</p>
      <button 
        onClick={onClose} 
        className={`p-1 rounded-lg hover:bg-black hover:bg-opacity-5 transition-colors`}
      >
        <X className="w-4 h-4 opacity-75" />
      </button>
    </div>
  );
}
