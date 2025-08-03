#!/bin/bash

# ClaudeCode Docs Integration Plugin installer script

set -e

echo "🚀 Installing ClaudeCode Docs Integration Plugin..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if ClaudeCode is installed
if ! command -v claudecode &> /dev/null; then
    echo -e "${RED}❌ ClaudeCode is not installed or not in PATH${NC}"
    echo -e "${YELLOW}Please install ClaudeCode first: https://docs.anthropic.com/claude-code${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2)
REQUIRED_VERSION="18.0.0"

if ! npm --version &> /dev/null; then
    echo -e "${RED}❌ Node.js and npm are required${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Checking requirements...${NC}"
echo "✅ ClaudeCode: $(claudecode --version)"
echo "✅ Node.js: $(node --version)"
echo "✅ npm: $(npm --version)"

# Build the project
echo -e "${BLUE}🔨 Building the plugin...${NC}"
npm install
npm run build

# Create ClaudeCode plugin directory
PLUGIN_DIR="$HOME/.claudecode/plugins/docs-integration"
echo -e "${BLUE}📁 Creating plugin directory: $PLUGIN_DIR${NC}"

mkdir -p "$PLUGIN_DIR"

# Copy built files
echo -e "${BLUE}📦 Installing plugin files...${NC}"
cp -r dist/* "$PLUGIN_DIR/"
cp claudecode-plugin.json "$PLUGIN_DIR/"
cp package.json "$PLUGIN_DIR/"
cp README.md "$PLUGIN_DIR/" 2>/dev/null || true

# Create or update plugins configuration
PLUGINS_CONFIG="$HOME/.claudecode/plugins.json"
echo -e "${BLUE}⚙️  Updating plugins configuration...${NC}"

if [ ! -f "$PLUGINS_CONFIG" ]; then
    echo '{}' > "$PLUGINS_CONFIG"
fi

# Use Node.js to update the JSON configuration
node -e "
const fs = require('fs');
const path = '$PLUGINS_CONFIG';
let config = {};

if (fs.existsSync(path)) {
    try {
        config = JSON.parse(fs.readFileSync(path, 'utf8'));
    } catch (e) {
        config = {};
    }
}

config['docs-integration'] = {
    enabled: true,
    autoActivate: true,
    path: '$PLUGIN_DIR',
    version: '0.1.0'
};

fs.writeFileSync(path, JSON.stringify(config, null, 2));
console.log('✅ Plugin configuration updated');
"

# Set proper permissions
chmod -R 755 "$PLUGIN_DIR"

# Create desktop entry (Linux only)
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    DESKTOP_FILE="$HOME/.local/share/applications/claudecode-docs.desktop"
    
    cat > "$DESKTOP_FILE" << EOF
[Desktop Entry]
Name=ClaudeCode Docs
Comment=Documentation search for ClaudeCode
Exec=claudecode docs %U
Icon=documentation
Type=Application
Categories=Development;Documentation;
MimeType=text/markdown;text/plain;
EOF
    
    chmod +x "$DESKTOP_FILE"
    echo -e "${GREEN}✅ Desktop entry created${NC}"
fi

# Installation success
echo -e "${GREEN}🎉 ClaudeCode Docs Integration Plugin installed successfully!${NC}"
echo ""
echo -e "${YELLOW}📚 Getting Started:${NC}"
echo "1. Restart ClaudeCode to activate the plugin"
echo "2. Run: ${BLUE}claude docs help${NC}"
echo "3. Search documentation: ${BLUE}claude docs react hooks${NC}"
echo "4. Configure settings: ${BLUE}claude docs config${NC}"
echo ""
echo -e "${YELLOW}📖 Documentation:${NC}"
echo "• Plugin docs: $PLUGIN_DIR/README.md"
echo "• Integration guide: ./CLAUDECODE_INTEGRATION.md"
echo "• Configuration: ~/.claudecode/docs-config.json"
echo ""
echo -e "${YELLOW}🔧 Troubleshooting:${NC}"
echo "• Check logs: ~/.claudecode/logs/"
echo "• Reset config: ${BLUE}claude docs config reset${NC}"
echo "• Reinstall: ${BLUE}./scripts/install-plugin.sh${NC}"
echo ""
echo -e "${GREEN}Happy coding with enhanced documentation! 🚀${NC}"