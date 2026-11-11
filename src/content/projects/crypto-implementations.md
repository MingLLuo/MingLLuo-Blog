---
title: "Cryptographic implementations"
summary: "Implementations of FrodoKEM-640-SHAKE, Ed25519, X25519, and ChaCha20-Poly1305."
period: "2026"
order: 3
featured: true
draft: false
tech: [Rust, C]
links:
  - label: FrodoKEM
    href: https://github.com/MingLLuo/frodokem-640-shake
  - label: Ed25519
    href: https://github.com/MingLLuo/ed25519-signatures
  - label: X25519
    href: https://github.com/MingLLuo/x25519-rust
  - label: ChaCha20-Poly1305
    href: https://github.com/MingLLuo/chacha20-poly1305-aead
---
I implemented FrodoKEM-640-SHAKE, Ed25519, and X25519 in Rust, and ChaCha20-Poly1305 in C.

Validation includes known-answer tests for FrodoKEM decapsulation and test vectors from RFC 8032 and RFC 7748 for Ed25519 and X25519.
