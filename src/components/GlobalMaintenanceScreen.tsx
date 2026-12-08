export function GlobalMaintenanceScreen() {
  return (
    <div className="min-h-screen bg-[#ffffff] text-[#202124] flex items-start justify-center px-6 pt-[14vh] font-sans select-none">
      <div className="w-full max-w-[600px] space-y-5">
        {/* Minimal Browser-Style Sad Page / Server Icon */}
        <svg
          className="w-12 h-12 text-[#5f6368]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="15" x2="15" y2="15" />
          <line x1="9.5" y1="11.5" x2="9.51" y2="11.5" strokeWidth="2" />
          <line x1="14.5" y1="11.5" x2="14.51" y2="11.5" strokeWidth="2" />
        </svg>

        <h1 className="text-[22px] font-normal text-[#202124] leading-snug">
          This site can&rsquo;t be reached
        </h1>

        <div className="text-[14px] text-[#5f6368] space-y-3 leading-relaxed">
          <p>
            The server is temporarily unable to service your request due to maintenance downtime or capacity problems. Please try again later.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Try reloading the page in a few minutes</li>
            <li>Checking the network connection</li>
          </ul>
        </div>

        <p className="text-[11px] font-mono text-[#5f6368] tracking-wide pt-1">
          ERR_SERVICE_UNAVAILABLE (HTTP 503)
        </p>

        <div className="pt-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded bg-[#1a73e8] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#1765cc] transition-colors cursor-pointer"
          >
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}
