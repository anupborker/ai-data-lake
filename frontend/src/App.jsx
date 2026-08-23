import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import FileUpload from "./components/FileUpload";
import FileList from "./components/FileList";
import MergedDataView from "./components/MergedDataView";
import ChatInterface from "./components/ChatInterface";
import { API_BASE } from "./config";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8000/api";

export default function App() {
  const [activeTab, setActiveTab] = useState("main"); // 'main' | 'db1' | 'db2'
  const [files, setFiles] = useState([]);
  const [recordsData, setRecordsData] = useState({
    columns: [],
    rows: [],
    total_count: 0,
  });

  // Dedicated state containers for each individual SQLite table
  const [db1Data, setDb1Data] = useState({
    columns: [],
    rows: [],
    total_count: 0,
  });
  const [db2Data, setDb2Data] = useState({
    columns: [],
    rows: [],
    total_count: 0,
  });
  const [loadingRecords, setLoadingRecords] = useState(false);
  const chatSectionRef = useRef(null);

  const fetchFiles = async () => {
    try {
      const res = await axios.get(`${API_BASE}/files`);
      setFiles(res.data);
    } catch (err) {
      console.error("Failed to load files:", err);
    }
  };

  const fetchAllTableData = async () => {
    setLoadingRecords(true);
    try {
      const [mergedRes, t1Res, t2Res] = await Promise.allSettled([
        axios.get(`${API_BASE}/records?limit=15`),
        axios.get(`${API_BASE}/table/table_1?limit=15`),
        axios.get(`${API_BASE}/table/table_2?limit=15`),
      ]);

      if (mergedRes.status === "fulfilled")
        setRecordsData(mergedRes.value.data);
      if (t1Res.status === "fulfilled") setDb1Data(t1Res.value.data);
      if (t2Res.status === "fulfilled") setDb2Data(t2Res.value.data);
    } catch (err) {
      console.error("Failed to load database records:", err);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    fetchFiles();
    fetchAllTableData();
  }, []);

  const handleUploadSuccess = () => {
    fetchFiles();
    fetchAllTableData();
  };

  const scrollToChat = () => {
    setActiveTab("main");
    setTimeout(() => {
      chatSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const file1 = files[0];
  const file2 = files[1];

  // Helper renderer for displaying SQLite tabular records
  const renderTableGrid = (tableData) => {
    if (!tableData || !tableData.rows || tableData.rows.length === 0) {
      return (
        <p style={{ color: "#78716c", fontSize: "13px", marginTop: "12px" }}>
          No records found in this SQLite table.
        </p>
      );
    }

    return (
      <div
        style={{
          maxHeight: "340px",
          overflowY: "auto",
          overflowX: "auto",
          border: "1px solid #e7e5e4",
          borderRadius: "10px",
          marginTop: "16px",
          backgroundColor: "#ffffff",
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
              backgroundColor: "#f5f5f4",
              zIndex: 1,
            }}
          >
            <tr style={{ borderBottom: "1px solid #e7e5e4" }}>
              {tableData.columns.map((col) => (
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
            {tableData.rows.map((row, idx) => (
              <tr
                key={idx}
                style={{
                  borderBottom: "1px solid #f5f5f4",
                  backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fafaf9",
                }}
              >
                {tableData.columns.map((col) => (
                  <td
                    key={col}
                    style={{
                      padding: "10px 14px",
                      color:
                        row[col] !== "" && row[col] !== null
                          ? "#292524"
                          : "#a8a29e",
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
    );
  };

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: "#fbfaf8",
        color: "#1c1917",
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      {/* 1. Left Sidebar Navigation Menu */}
      <aside
        style={{
          width: "280px",
          backgroundColor: "#292524",
          borderRight: "1px solid #1c1917",
          padding: "24px 16px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          color: "#e7e5e4",
        }}
      >
        <div>
          {/* Logo / Branding */}
          <div
            style={{
              padding: "0 12px 24px 12px",
              borderBottom: "1px solid #44403c",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: "700",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#a8a29e",
              }}
            >
              Enterprise PoC
            </span>
            <h2
              style={{
                fontSize: "18px",
                fontWeight: "800",
                color: "#fafaf9",
                margin: "4px 0 0 0",
              }}
            >
              Data Lakehouse
            </h2>
          </div>

          {/* Navigation Items */}
          <div
            style={{
              marginTop: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <button
              onClick={() => setActiveTab("main")}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "none",
                background: activeTab === "main" ? "#44403c" : "transparent",
                color: activeTab === "main" ? "#fafaf9" : "#a8a29e",
                fontWeight: activeTab === "main" ? "700" : "500",
                fontSize: "14px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                transition: "background 0.15s",
              }}
            >
              <span>⚡</span> Unified Lake & LLM Chat
            </button>

            <div
              style={{
                margin: "16px 12px 6px 12px",
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "#78716c",
              }}
            >
              SQLite Tables
            </div>

            {/* Source Database Table 1 */}
            <button
              onClick={() => setActiveTab("db1")}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "none",
                background: activeTab === "db1" ? "#44403c" : "transparent",
                color: activeTab === "db1" ? "#fafaf9" : "#a8a29e",
                fontWeight: activeTab === "db1" ? "700" : "500",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>📁</span> {file1 ? file1.name : "table_1"}
            </button>

            {/* Source Database Table 2 */}
            <button
              onClick={() => setActiveTab("db2")}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "none",
                background: activeTab === "db2" ? "#44403c" : "transparent",
                color: activeTab === "db2" ? "#fafaf9" : "#a8a29e",
                fontWeight: activeTab === "db2" ? "700" : "500",
                fontSize: "13px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span>📁</span> {file2 ? file2.name : "table_2"}
            </button>
          </div>
        </div>

        {/* Engine status indicator */}
        <div
          style={{
            background: "#1c1917",
            padding: "12px",
            borderRadius: "10px",
            fontSize: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              color: "#86efac",
              fontWeight: "600",
              marginBottom: "2px",
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "#22c55e",
              }}
            />
            Groq Llama-3.3 Active
          </div>
          <span style={{ color: "#78716c", fontSize: "11px" }}>
            SQLite Lake Engine Ready
          </span>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <main
        style={{
          flex: 1,
          padding: "36px 48px",
          overflowY: "auto",
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        {/* TAB 1: MAIN UNIFIED LAKE & CHAT VIEW */}
        {activeTab === "main" && (
          <div>
            <header style={{ marginBottom: "28px" }}>
              <h1
                style={{
                  fontSize: "28px",
                  fontWeight: "800",
                  color: "#1c1917",
                  margin: "0 0 6px 0",
                  letterSpacing: "-0.02em",
                }}
              >
                Enterprise CSV Lakehouse & SQL Agent
              </h1>
              <p style={{ color: "#78716c", fontSize: "14px", margin: 0 }}>
                Schema concatenation, unified relational storage, and natural
                language Text-to-SQL interface.
              </p>
            </header>

            {/* Ingest CSVs */}
            <FileUpload onUploadSuccess={handleUploadSuccess} />

            {/* Uploaded Artifacts & Links */}
            <FileList files={files} onQueryClick={scrollToChat} />

            {/* Merged Database Records */}
            <MergedDataView data={recordsData} loading={loadingRecords} />

            {/* LLM Text-to-SQL Query Chat */}
            <div ref={chatSectionRef}>
              <ChatInterface />
            </div>
          </div>
        )}

        {/* TAB 2: DATASET 1 DETAIL VIEW (Direct SQLite table_1) */}
        {activeTab === "db1" && (
          <div>
            <header style={{ marginBottom: "24px" }}>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  color: "#78716c",
                }}
              >
                SQLite Table: table_1
              </span>
              <h1
                style={{
                  fontSize: "26px",
                  fontWeight: "800",
                  color: "#1c1917",
                  margin: "4px 0 6px 0",
                }}
              >
                {file1 ? file1.name : "Dataset 1"}
              </h1>
            </header>

            {file1 ? (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e7e5e4",
                  borderRadius: "16px",
                  padding: "24px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      margin: 0,
                      color: "#1c1917",
                    }}
                  >
                    Table Records in SQLite
                  </h3>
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
                    {db1Data.total_count} Rows in SQLite
                  </span>
                </div>

                <p
                  style={{
                    fontSize: "13px",
                    color: "#78716c",
                    margin: "6px 0 14px 0",
                  }}
                >
                  Loaded directly from table{" "}
                  <code style={{ color: "#b45309" }}>table_1</code> in SQLite.
                </p>

                {renderTableGrid(db1Data)}

                <div
                  style={{
                    marginTop: "20px",
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                  }}
                >
                  <a
                    href={file1.download_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      color: "#b45309",
                      fontWeight: "600",
                      textDecoration: "none",
                      fontSize: "13px",
                    }}
                  >
                    Download Raw CSV ↗
                  </a>
                  <button
                    onClick={scrollToChat}
                    style={{
                      marginLeft: "auto",
                      padding: "8px 16px",
                      background: "#292524",
                      color: "#fafaf9",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "600",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Query in Chat Agent 💬
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: "#78716c" }}>
                No file uploaded for Dataset 1 yet. Upload on the main tab.
              </p>
            )}
          </div>
        )}

        {/* TAB 3: DATASET 2 DETAIL VIEW (Direct SQLite table_2) */}
        {activeTab === "db2" && (
          <div>
            <header style={{ marginBottom: "24px" }}>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  color: "#78716c",
                }}
              >
                SQLite Table: table_2
              </span>
              <h1
                style={{
                  fontSize: "26px",
                  fontWeight: "800",
                  color: "#1c1917",
                  margin: "4px 0 6px 0",
                }}
              >
                {file2 ? file2.name : "Dataset 2"}
              </h1>
            </header>

            {file2 ? (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e7e5e4",
                  borderRadius: "16px",
                  padding: "24px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      margin: 0,
                      color: "#1c1917",
                    }}
                  >
                    Table Records in SQLite
                  </h3>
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
                    {db2Data.total_count} Rows in SQLite
                  </span>
                </div>

                <p
                  style={{
                    fontSize: "13px",
                    color: "#78716c",
                    margin: "6px 0 14px 0",
                  }}
                >
                  Loaded directly from table{" "}
                  <code style={{ color: "#b45309" }}>table_2</code> in SQLite.
                </p>

                {renderTableGrid(db2Data)}

                <div
                  style={{
                    marginTop: "20px",
                    display: "flex",
                    gap: "12px",
                    alignItems: "center",
                  }}
                >
                  <a
                    href={file2.download_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      color: "#b45309",
                      fontWeight: "600",
                      textDecoration: "none",
                      fontSize: "13px",
                    }}
                  >
                    Download Raw CSV ↗
                  </a>
                  <button
                    onClick={scrollToChat}
                    style={{
                      marginLeft: "auto",
                      padding: "8px 16px",
                      background: "#292524",
                      color: "#fafaf9",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "600",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Query in Chat Agent 💬
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ color: "#78716c" }}>
                No file uploaded for Dataset 2 yet. Upload on the main tab.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
