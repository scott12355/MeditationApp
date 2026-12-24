#!/bin/bash

# Xcode Cloud runs this after cloning the repo and before building the app.
# It installs what the repo leaves out: Node, the npm packages and the Pods.
# How builds are set up: README.md, "Automatic builds".

set -euo pipefail

# CocoaPods stops on a machine whose language isn't set to UTF-8.
export LANG=en_US.UTF-8

cd "$(dirname "$0")/../.."

node_formula="node@$(cat .node-version)"
echo "Installing $node_formula"
export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_NO_INSTALL_CLEANUP=1
brew install "$node_formula"
node_bin="$(brew --prefix "$node_formula")/bin"
export PATH="$node_bin:$PATH"
node --version

echo "Installing npm packages"
npm ci --no-audit --no-fund

# A failure here stops the build, so a broken app never reaches TestFlight.
npm run check

# Xcode's build steps don't get this script's PATH. They read this file.
cat > ios/.xcode.env.local <<ENV
export PATH="$node_bin:\$PATH"
export NODE_BINARY="$node_bin/node"
ENV

echo "Installing Pods"
cd ios
pod install
