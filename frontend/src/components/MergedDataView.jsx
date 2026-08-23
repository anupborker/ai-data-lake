import React from "react";

export default function MergedDataView({ data, loading }) {
  if (loading) {
    return (
      <div
        style={{
          padding: "20px",
          textAlign: "center",
          color: "#78716c",
          fontSize: "13px",
        }}
      >
        Loading database records...
      </div>
    );
  }

  if (!data || !data.rows || data.rows.length === 0) return null;

  return (
    <section
      style={{
        background: "#ffffff",
        border: "1px solid #e7e5e4",
        borderRadius: "16px",
        padding: "24px",
        marginBottom: "24px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.02)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <div>
          <h2
            style={{
              fontSize: "16px",
              fontWeight: "700",
              color: "#1c1917",
              margin: 0,
            }}
          >
            3. Merged Data Lake Records
          </h2>
          <span style={{ fontSize: "13px", color: "#78716c" }}>
            Live preview of SQLite database records
          </span>
        </div>
        <span
          style={{
            background: "#f5f5f4",
            border: "1px solid #e7e5e4",
            color: "#57534e",
            fontSize: "12px",
            padding: "4px 10px",
            borderRadius: "9999px",
            fontWeight: "600",
          }}
        >
          {data.total_count} Total Rows Indexed
        </span>
      </div>

      <div
        style={{
          maxHeight: "280px",
          overflowY: "auto",
          overflowX: "auto",
          border: "1px solid #e7e5e4",
          borderRadius: "10px",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px",
            textAlign: "left",
          }}
        >
          <thead
            style={{
              position: "sticky",
              top: 0,
              background: "#f5f5f4",
              zIndex: 1,
            }}
          >
            <tr style={{ borderBottom: "1px solid #e7e5e4" }}>
              {data.columns.map((col) => (
                <th
                  key={col}
                  style={{
                    padding: "10px 14px",
                    color: "#57534e",
                    fontWeight: "700",
                    whiteSpace: "nowrap",
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, idx) => (
              <tr
                key={idx}
                style={{
                  borderBottom: "1px solid #f5f5f4",
                  background: idx % 2 === 0 ? "#ffffff" : "#fafaf9",
                }}
              >
                {data.columns.map((col) => (
                  <td
                    key={col}
                    style={{
                      padding: "10px 14px",
                      color: row[col] ? "#292524" : "#a8a29e",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row[col] !== "" && row[col] !== null
                      ? String(row[col])
                      : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
