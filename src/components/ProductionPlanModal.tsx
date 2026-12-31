<style media="print">{`
        @page {
          size: letter portrait;
          margin: 6mm;
        }
        @media print {
          html, body, #root {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          body > *:not(#production-plan-print-root) {
            display: none !important;
          }
          #production-plan-print-root {
            position: relative !important;
            inset: auto !important;
            display: block !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          #production-plan-print-root .grid,
          #production-plan-print-root main {
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }
          #production-plan-print-sheet {
            width: 100% !important;
            max-width: none !important;
            border: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          #production-plan-print-sheet svg {
            max-height: 430px !important;
            width: 100% !important;
          }
        }
      `}</style>
