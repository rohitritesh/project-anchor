#!/bin/bash
# ─────────────────────────────────────────────────────────────
# Anchor - Quick Start
#
# Everything is automated. Just run:
#   docker compose up --build -d
#
# First run takes 5-15 minutes (downloading the LLM model).
# Watch progress with: docker compose logs -f ollama
#
# Once you see "[anchor] ✓ Ready to accept queries",
# open http://localhost in your browser.
# ─────────────────────────────────────────────────────────────

set -e

echo "╔══════════════════════════════════════════╗"
echo "║       Project Anchor - Quick Start       ║"
echo "╚══════════════════════════════════════════╝"
echo ""
echo "Starting all services..."
echo ""

docker compose up --build -d

echo ""
echo "Services starting. On first run, the LLM model"
echo "will download automatically (5-15 minutes)."
echo ""
echo "Watch progress:"
echo "  docker compose logs -f ollama"
echo ""
echo "Once ready, open: http://localhost"
echo ""
