import React, { useState } from "react";
import axios from "axios";
import { API_BASE } from "../config";

export default function FileUpload({ onUploadSuccess }) {
  const [file1, setFile1] = useState(null);
  const [file2, setFile2] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleFileChange = (e, setFile) => {
    const selected = e.target.files[0];
    if (selected && !selected.name.endsWith(".csv")) {
      setError("Please select a valid .csv file.");
      setFile(null);
      e.target.value = "";
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file1 || !file2) {
      setError("Select both CSV files to perform ingestion.");
      return;
    }

    const formData = new FormData();
    formData.append("file1", file1);
    formData.append("file2", file2);

    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      // FIXED: Used backticks (`) instead of double quotes (")
      const response = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccessMsg(
        `Merged & indexed ${response.data.stats.total_rows} records into SQLite.`,
      );
      onUploadSuccess();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to upload and merge datasets.",
      );
    } finally {
      setLoading(false);
    }
  };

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
          1. Ingest & Merge CSV Datasets
        </h2>
        <span style={{ fontSize: "13px", color: "#78716c" }}>
          Upload two CSV files with shared headers to normalize schema and
          persist
        </span>
      </div>

      {error && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            padding: "10px 14px",
            borderRadius: "8px",
            fontSize: "13px",
            marginBottom: "14px",
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {successMsg && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#15803d",
            padding: "10px 14px",
            borderRadius: "8px",
            fontSize: "13px",
            marginBottom: "14px",
          }}
        >
          ✓ {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              background: "#f5f5f4",
              border: "1px dashed #d6d3d1",
              borderRadius: "12px",
              padding: "16px",
            }}
          >
            <label
              style={{
                display: "block",
                fontSize: "12px",
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "#57534e",
                marginBottom: "8px",
              }}
            >
              Primary CSV Dataset
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFileChange(e, setFile1)}
              style={{ fontSize: "13px", color: "#44403c" }}
            />
          </div>

          <div
            style={{
              background: "#f5f5f4",
              border: "1px dashed #d6d3d1",
              borderRadius: "12px",
              padding: "16px",
            }}
          >
            <label
              style={{
                display: "block",
                fontSize: "12px",
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "#57534e",
                marginBottom: "8px",
              }}
            >
              Secondary CSV Dataset
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleFileChange(e, setFile2)}
              style={{ fontSize: "13px", color: "#44403c" }}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            background: loading ? "#78716c" : "#292524",
            color: "#fafaf9",
            border: "none",
            borderRadius: "10px",
            padding: "10px 20px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: loading ? "not-allowed" : "pointer",
            transition: "all 0.15s ease",
          }}
        >
          {loading
            ? "Processing Pipeline..."
            : "Execute Schema Concatenation & Ingest"}
        </button>
      </form>
    </section>
  );
}
