import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 py-8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} SmartDine. All rights reserved.
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
          Made with ❤️ for fine dining & seamless table reservations.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
