import React from "react";

export default function FileList({ files, onQueryClick }) {
  // Ensure files is strictly an Array with items before attempting render[cite: 2]
  if (!files || !Array.isArray(files) || files.length === 0) {
    return null;
  }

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
      <div style={{ marginBottom: "16px" }}>
        <h2
          style={{
            fontSize: "16px",
            fontWeight: "700",
            color: "#1c1917",
            margin: 0,
          }}
        >
          2. Uploaded Artifacts & File Registry
        </h2>
        <span style={{ fontSize: "13px", color: "#78716c" }}>
          Raw dataset storage with direct download links and agent hooks
        </span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            textAlign: "left",
          }}
        >
          <thead>
            <tr style={{ borderBottom: "1px solid #e7e5e4" }}>
              <th
                style={{
                  padding: "10px 14px",
                  fontSize: "12px",
                  color: "#78716c",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                File Name
              </th>
              <th
                style={{
                  padding: "10px 14px",
                  fontSize: "12px",
                  color: "#78716c",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Size
              </th>
              <th
                style={{
                  padding: "10px 14px",
                  fontSize: "12px",
                  color: "#78716c",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Raw Artifact
              </th>
              <th
                style={{
                  padding: "10px 14px",
                  fontSize: "12px",
                  color: "#78716c",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  textAlign: "right",
                }}
              >
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(files) &&
              files.map((file, idx) => (
                <tr key={idx} style={{ borderBottom: "1px solid #f5f5f4" }}>
                  <td
                    style={{
                      padding: "12px 14px",
                      fontSize: "14px",
                      fontWeight: "600",
                      color: "#292524",
                    }}
                  >
                    📄 {file.name}
                  </td>
                  <td
                    style={{
                      padding: "12px 14px",
                      fontSize: "13px",
                      color: "#78716c",
                    }}
                  >
                    {file.size_kb} KB
                  </td>
                  <td style={{ padding: "12px 14px" }}>
                    <a
                      href={file.download_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: "13px",
                        color: "#b45309",
                        textDecoration: "none",
                        fontWeight: "600",
                      }}
                    >
                      Open Raw File ↗
                    </a>
                  </td>
                  <td style={{ padding: "12px 14px", textAlign: "right" }}>
                    <button
                      onClick={onQueryClick}
                      style={{
                        background: "#f5f5f4",
                        border: "1px solid #d6d3d1",
                        color: "#292524",
                        padding: "6px 12px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      Query Lake 💬
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
