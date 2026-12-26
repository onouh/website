import type { Project } from "../../types";

export const veripay: Project = {
  slug: "veripay",
  name: "VeriPay",
  icon: "shield",
  lang: "Python / FastAPI",
  contribution:
    "I designed the service contracts and built the path from a payment event to the analyst’s review queue, including the feedback used for retraining.",
  thumbnail: {
    src: "/projects/veripay.svg",
    caption: "Kafka and PyFlink turn payments into features. Risk models flag transactions for review, and analysts supply feedback for retraining.",
    background: "#dff4f0",
  },
  summary:
    "VeriPay scores transactions as they arrive. Analysts can inspect the evidence behind each alert and send their decisions back for retraining.",
  tags: [
    "Microservices",
    "Kafka",
    "PyFlink",
    "XGBoost",
    "PostgreSQL",
    "React",
  ],
  filters: ["ml", "software"],
  featured: true,
  metrics: [
    { value: "26", label: "FastAPI/gRPC services" },
    { value: "5", label: "PostgreSQL domains" },
    { value: "1", label: "command boots the full stack" },
  ],
  repo: "https://github.com/amouriii/VeriPay",
  bullets: [
    "Architected 26 FastAPI/gRPC microservices — one per diagrammed component — with protobuf contracts as the shared boundary between Python and TypeScript consumers.",
    "Streamed transaction features through Apache Kafka and PyFlink aggregation jobs into a Redis feature store, serving XGBoost and Isolation Forest scoring with SHAP-style attribution.",
    "Partitioned the data plane into five logical PostgreSQL databases (customer, bank, fraud-ops, merchant, mobile), joining across domains by stable IDs and API contracts instead of cross-database foreign keys.",
    "Built the fraud-operations lifecycle end to end: alert queue, evidence-backed investigation workspace with timeline and feature tabs, analyst feedback loop, and a governed local-LLM explanation boundary feeding model retraining.",
  ],
};
