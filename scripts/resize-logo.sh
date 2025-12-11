#!/bin/bash

# Script to resize logo image for Fanverse Sports app
# Usage: ./scripts/resize-logo.sh <path-to-your-logo-image>

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "Error: ImageMagick (convert) is not installed."
    echo "Please install it with: sudo apt-get install imagemagick"
    exit 1
fi

# Check if source image is provided
if [ -z "$1" ]; then
    echo -e "${YELLOW}Usage: ./scripts/resize-logo.sh <path-to-your-logo-image>${NC}"
    echo ""
    echo "Example: ./scripts/resize-logo.sh ~/Downloads/logo.png"
    echo ""
    echo "This script will create the following files:"
    echo "  - assets/images/icon.png (1024x1024px)"
    echo "  - assets/images/adaptive-icon.png (1024x1024px)"
    echo "  - assets/images/splash-icon.png (300x300px)"
    echo "  - assets/images/favicon.png (64x64px)"
    exit 1
fi

SOURCE_IMAGE="$1"

# Check if source image exists
if [ ! -f "$SOURCE_IMAGE" ]; then
    echo -e "${YELLOW}Error: Source image not found: $SOURCE_IMAGE${NC}"
    exit 1
fi

# Create assets/images directory if it doesn't exist
mkdir -p assets/images

echo -e "${BLUE}Resizing logo image...${NC}"
echo "Source: $SOURCE_IMAGE"
echo ""

# Resize to 1024x1024 for icon.png
echo -e "${GREEN}Creating icon.png (1024x1024px)...${NC}"
convert "$SOURCE_IMAGE" -resize 1024x1024^ -gravity center -extent 1024x1024 -quality 100 assets/images/icon.png

# Resize to 1024x1024 for adaptive-icon.png
echo -e "${GREEN}Creating adaptive-icon.png (1024x1024px)...${NC}"
convert "$SOURCE_IMAGE" -resize 1024x1024^ -gravity center -extent 1024x1024 -quality 100 assets/images/adaptive-icon.png

# Resize to 300x300 for splash-icon.png
echo -e "${GREEN}Creating splash-icon.png (300x300px)...${NC}"
convert "$SOURCE_IMAGE" -resize 300x300^ -gravity center -extent 300x300 -quality 100 assets/images/splash-icon.png

# Resize to 64x64 for favicon.png
echo -e "${GREEN}Creating favicon.png (64x64px)...${NC}"
convert "$SOURCE_IMAGE" -resize 64x64^ -gravity center -extent 64x64 -quality 100 assets/images/favicon.png

echo ""
echo -e "${GREEN}✓ All logo images created successfully!${NC}"
echo ""
echo "Created files:"
echo "  ✓ assets/images/icon.png (1024x1024px)"
echo "  ✓ assets/images/adaptive-icon.png (1024x1024px)"
echo "  ✓ assets/images/splash-icon.png (300x300px)"
echo "  ✓ assets/images/favicon.png (64x64px)"
echo ""
echo -e "${BLUE}Your logo is now ready to use in the app!${NC}"

