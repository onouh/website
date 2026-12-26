import type { Project } from "../../types";

export const oracle: Project = {
  slug: "oracle",
  name: "Oracle",
  icon: "layers",
  lang: "C++20 / Metal",
  contribution:
    "I built the C++ engine that splits model layers across three Macs and designed the 76-byte header that carries tensors between them.",
  thumbnail: {
    src: "/projects/oracle.svg",
    caption: "Each Mac runs one group of layers. The last Mac returns token scores to the first for sampling.",
    background: "#0b1c3f",
  },
  summary:
    "A C++20 engine splits inference across three Macs. Each Mac keeps its own cache and passes activations to the next over Thunderbolt.",
  tags: [
    "Distributed Systems",
    "C++20",
    "Inference",
    "Thunderbolt-3",
    "Metal",
  ],
  filters: ["systems"],
  featured: true,
  metrics: [
    { value: "70B", label: "parameter allocation target" },
    { value: "3", label: "Macs in the Thunderbolt-3 pipeline" },
    { value: "76", label: "bytes per tensor header" },
  ],
  repo: "https://github.com/amouriii/Oracle",
  bullets: [
    "Built a C++20 inference engine that partitions transformer layers across a Thunderbolt-3 IP mesh of Macs, keeping KV caches local to each worker and streaming F16 activations between stages.",
    "Designed a 76-byte packed binary TensorHeader wire protocol (magic ORCL, writev/readv header+body) with zero protobuf or JSON on the hot path, plus a POSIX shared-memory SPSC ring for the local hop.",
    "Exposed an OpenAI-compatible HTTP API (POST /v1/chat/completions with SSE) on the master node so iPhone and curl clients talk to the cluster like any hosted model.",
    "Gated the build with four performance phases — network bench (>8 Gbps TCP), allocation, tensor-pass checksum, end-to-end inference — each with its own script and pass criteria.",
  ],
};
