#!/bin/bash
# ─────────────────────────────────────────────────────────────
# Ollama entrypoint for Project Anchor
# 
# 1. Starts the Ollama server in the background
# 2. Waits for it to be ready
# 3. Pulls the base model (if not already present)
# 4. Creates anchor-phi4 with reduced context (if not already present)
# 5. Keeps the server running in the foreground
# ─────────────────────────────────────────────────────────────

set -e

BASE_MODEL="MHKetbi/Unsloth-Phi-4-mini-instruct:q8_0"
CUSTOM_MODEL="anchor-phi4"

# Start Ollama server in the background
ollama serve &
SERVER_PID=$!

# Wait for Ollama to be ready
echo "[anchor] Waiting for Ollama server to start..."
for i in $(seq 1 60); do
    if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
        echo "[anchor] Ollama server is ready"
        break
    fi
    sleep 2
done

# Check if custom model already exists
if ollama list | grep -q "$CUSTOM_MODEL"; then
    echo "[anchor] Custom model '$CUSTOM_MODEL' already exists, skipping setup"
else
    # Pull the base model if not present
    if ollama list | grep -q "$BASE_MODEL"; then
        echo "[anchor] Base model already pulled"
    else
        echo "[anchor] Pulling base model: $BASE_MODEL"
        echo "[anchor] This will take 5-15 minutes on first run..."
        ollama pull "$BASE_MODEL"
        echo "[anchor] Base model pulled successfully"
    fi

    # Create the custom model with reduced context
    echo "[anchor] Creating custom model '$CUSTOM_MODEL' with 4096 context..."
    cat > /tmp/Modelfile << EOF
FROM $BASE_MODEL
PARAMETER num_ctx 4096
EOF
    ollama create "$CUSTOM_MODEL" -f /tmp/Modelfile
    echo "[anchor] Custom model created successfully"
fi

echo "[anchor] ✓ Ready to accept queries"

# Keep the server running in the foreground
wait $SERVER_PID
