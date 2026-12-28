import type { Project } from "../../types";

export const p2pCasp: Project = {
  slug: "p2p-casp",
  name: "P2P-CASP",
  icon: "graph",
  lang: "Python / UDP",
  contribution:
    "I built the peer scheduler that chooses where to request each map chunk and the test runner that measures how peers respond to loss, delay and disconnects.",
  summary:
    "Four peers rebuild a map over UDP by sharing verified chunks. With the server capped at 50 kbps, even the slowest baseline client finished in 3.16 seconds.",
  tags: ["Peer-to-peer", "UDP", "Linux netem", "Docker"],
  filters: ["systems"],
  metrics: [
    { value: "256", label: "chunks per map" },
    { value: "75%", label: "of baseline chunks from peers" },
    { value: "20", label: "Linux network trials" },
  ],
  thumbnail: {
    src: "/projects/p2p-casp.svg",
    caption:
      "The server seeds different parts of the map to four clients. Each client can share a verified chunk before it has the whole map.",
    background: "#102338",
  },
  repo: "https://github.com/onouh/P2P-CASP",
  bullets: [
    "Implemented peer selection for a UDP map streaming protocol using chunk availability, round-trip time and packet loss.",
    "Automated 20 trials in Linux network namespaces with a 50 kbps server cap, testing baseline traffic, packet loss, unequal delay and peer departure.",
    "Verified all 75 expected maps across the four scenarios. Peers supplied 75% of accepted chunks in every baseline trial.",
  ],
};
