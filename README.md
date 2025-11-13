# Swarm AI DApp (Paranox Hackathon) — Farmer Pest Detection

Lightweight decentralized web app that helps farmers detect pest infections by collecting farmer-submitted images and metadata, rewarding contributions with a token simulation, and enabling community governance via a DAO-style proposal. Data is stored in Firestore and updated with transactions to preserve immutability and auditability (simulated Web3 flow).

---

**Platform Overview**

<br>
<img src="./src/img8.jpg" width="560" />

<br>
<img src="./src/img9.jpg" width="560" />

---

## Key files and symbols
- Main UI and logic: `src/SwarmDashboard.jsx`
  - Components: `SwarmWallet`, `DaoGovernance`, `OutbreakMap`
  - Core functions: `handleImageUpload`, `handleVote`
  - Config: `firebaseConfig`, `DAO_PROPOSAL_ID`
- App entry: `src/index.js`
- Static page: `public/index.html`
- Tailwind / PostCSS: `tailwind.config.js`, `postcss.config.js`, `src/index.css`
- Package scripts and deps: `package.json`

## Features
- Farmer image contribution flow that mints simulated $PEST tokens (see `handleImageUpload`).
- DAO voting on model parameters with transaction-backed updates and voter tracking (see `handleVote` and `DAO_PROPOSAL_ID`).
- Real-time UI with Firestore listeners and transactions for atomic updates.
- Explainable AI demo UI and a mock federated-learning ("FL") update flow.
- TailwindCSS for styling and responsive layout.

## Notes & customization
- Replace the embedded Firebase config (`firebaseConfig`) with your Firebase project values or inject via environment variables for production use.
- This project simulates token issuance and DAO writes using Firestore transactions and is intended as a hackathon demo—treat backend flows as prototypes before production deployment.
- Consider extracting components into separate files for maintainability and adding proper Web3 integrations for real token and on-chain DAO governance.
