"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function CustomerRatingPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code || "";
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!code) return;
    fetch(`/api/rate/${encodeURIComponent(code)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) setError(d.error || "Invalid rating link.");
        else {
          setData(d);
          if (d.rating) {
            setStars(d.rating);
            setComment(d.comment || "");
            setSubmitted(true);
          }
        }
      })
      .catch(() => setError("Network error. Please try again."));
  }, [code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (stars < 1 || stars > 5) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/rate/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit", rating: stars, comment }),
      });
      const d = await res.json();
      if (res.ok) {
        setSubmitted(true);
        setData((prev: any) => ({ ...prev, rating: stars, comment, googleReviewUrl: d.googleReviewUrl }));
      } else {
        setError(d.error || "Could not submit rating.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleClick() {
    fetch(`/api/rate/${encodeURIComponent(code)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "google_clicked" }),
    }).catch(() => {});
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f4f6fb", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 20, padding: 24, boxShadow: "0 10px 30px rgba(53,55,159,0.12)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#35379f", color: "#fff", display: "grid", placeItems: "center", fontWeight: 800, fontSize: 18 }}>OC</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, color: "#1f2033" }}>OMAA Company</div>
            <div style={{ fontSize: 13, color: "#5f6673" }}>Service Rating &amp; Review</div>
          </div>
        </div>

        {error ? (
          <div style={{ background: "#fde8e8", color: "#c62828", padding: 14, borderRadius: 12, fontWeight: 600 }}>{error}</div>
        ) : !data ? (
          <div style={{ padding: 24, textAlign: "center", color: "#5f6673" }}>Loading...</div>
        ) : (
          <>
            <div style={{ background: "#eef0fb", borderRadius: 12, padding: 14, marginBottom: 18, fontSize: 14 }}>
              <div><strong>Customer:</strong> {data.customerName}</div>
              <div><strong>Service:</strong> {data.serviceName}</div>
              <div><strong>Partner:</strong> {data.partnerName}</div>
            </div>

            {submitted ? (
              <div style={{ textAlign: "center" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#15803d", color: "#fff", display: "grid", placeItems: "center", fontSize: 28, margin: "0 auto 12px" }}>✓</div>
                <h2 style={{ fontSize: 20, margin: "0 0 8px", color: "#1f2033" }}>धन्यवाद {data.customerName} जी!</h2>
                <p style={{ color: "#5f6673", fontSize: 14, marginBottom: 16 }}>आपकी {stars} ★ रेटिंग सेव हो गई है।</p>
                <a
                  href={data.googleReviewUrl || "https://g.page/r/Cboe2hJIQuEoEAE/review"}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleGoogleClick}
                  style={{ display: "block", width: "100%", padding: "12px 16px", borderRadius: 12, background: "#15803d", color: "#fff", fontWeight: 700, textDecoration: "none", fontSize: 16 }}
                >
                  ⭐ Google पर भी रिव्यू दें
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div style={{ fontWeight: 700, marginBottom: 8, textAlign: "center" }}>आपका अनुभव कैसा रहा?</div>
                <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 16 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      style={{ fontSize: 38, background: "none", border: 0, cursor: "pointer", color: n <= stars ? "#f5a400" : "#cbd5e1", padding: 4 }}
                      aria-label={`${n} star`}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="अपना अनुभव लिखें (वैकल्पिक)"
                  rows={3}
                  style={{ width: "100%", padding: 12, borderRadius: 12, border: "1px solid #cbd5e1", fontSize: 14, marginBottom: 14, boxSizing: "border-box" }}
                />
                <button
                  type="submit"
                  disabled={stars < 1 || submitting}
                  style={{ width: "100%", padding: "12px 16px", borderRadius: 12, border: 0, background: stars < 1 ? "#94a3b8" : "#35379f", color: "#fff", fontWeight: 700, fontSize: 16, cursor: stars < 1 ? "not-allowed" : "pointer" }}
                >
                  {submitting ? "Submitting..." : "रेटिंग सबमिट करें"}
                </button>
              </form>
            )}
          </>
        )}

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 12, color: "#5f6673" }}>
          कोई समस्या हो तो कॉल करें: <a href="tel:+919999251966" style={{ color: "#35379f", fontWeight: 700 }}>9999251966</a> · omaacompany.com
        </div>
      </div>
    </div>
  );
}
