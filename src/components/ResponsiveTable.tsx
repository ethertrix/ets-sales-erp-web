'use client';

import { useId } from 'react';

interface ResponsiveTableProps {
  caption: string;
  headers: string[];
  children: React.ReactNode;
}

export function ResponsiveTable({
  caption,
  headers,
  children,
}: ResponsiveTableProps) {
  const captionId = useId();

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="table-wrapper"
    >
      <table className="erp-table">
        <caption id={captionId} className="visually-hidden">
          {caption}
        </caption>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
