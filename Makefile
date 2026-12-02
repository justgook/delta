BUILD_DIR := build.nosync

WIKI_REPOSITORY ?= https://github.com/justgook/wiki
WIKI_VERSION ?= e8ed00d72e81565436fc899b7cedb261b1711461
WIKI_ENGINE ?= $(BUILD_DIR)/wiki-engine
WIKI_OUTPUT ?= $(BUILD_DIR)/wiki-site
WIKI_SOURCE ?= $(if $(wildcard _config.md),.,content)
PORT ?= 8080
VALIDATE_FLAGS ?=
WIKI_RUNTIME = $(if $(wildcard app.js),.,$(WIKI_ENGINE))

.PHONY: build serve validate clean reinstall-engine

build: $(WIKI_RUNTIME)/scripts/serve.mjs
	@bash .tools-src/with-wiki-source.sh "$(WIKI_SOURCE)" "$(BUILD_DIR)" "$(WIKI_OUTPUT)" \
		bash "$(WIKI_RUNTIME)/scripts/build.sh" "$(WIKI_OUTPUT)"

validate: $(WIKI_RUNTIME)/scripts/serve.mjs
	@bash .tools-src/with-wiki-source.sh "$(WIKI_SOURCE)" "$(BUILD_DIR)" "$(WIKI_OUTPUT)" \
		node "$(WIKI_RUNTIME)/scripts/validate.mjs" $(VALIDATE_FLAGS)

serve: $(WIKI_RUNTIME)/scripts/serve.mjs
	@command -v bun >/dev/null 2>&1 && exec bun "$(WIKI_RUNTIME)/scripts/serve.mjs" "$(WIKI_SOURCE)" "$(PORT)"; \
	command -v node >/dev/null 2>&1 && exec node "$(WIKI_RUNTIME)/scripts/serve.mjs" "$(WIKI_SOURCE)" "$(PORT)"; \
	command -v python3 >/dev/null 2>&1 && exec python3 "$(WIKI_RUNTIME)/scripts/serve.py" "$(WIKI_SOURCE)" "$(PORT)"; \
	command -v python >/dev/null 2>&1 && exec python "$(WIKI_RUNTIME)/scripts/serve.py" "$(WIKI_SOURCE)" "$(PORT)"; \
	echo "make serve requires Bun, Node.js, or Python" >&2; exit 1

$(WIKI_ENGINE)/scripts/serve.mjs:
	@set -eu; \
	mkdir -p "$(BUILD_DIR)" "$(dir $(WIKI_ENGINE))"; \
	tmp=$$(mktemp -d "$(BUILD_DIR)/engine-install.XXXXXX"); \
	trap 'rm -rf "$$tmp"' EXIT INT TERM; \
	archive="$(WIKI_REPOSITORY)/archive/$(WIKI_VERSION).tar.gz"; \
	echo "Downloading wiki engine $(WIKI_VERSION)..."; \
	if command -v curl >/dev/null 2>&1; then curl -fsSL "$$archive" -o "$$tmp/wiki.tar.gz"; \
	elif command -v wget >/dev/null 2>&1; then wget -qO "$$tmp/wiki.tar.gz" "$$archive"; \
	else echo "Installing the wiki engine requires curl or wget" >&2; exit 1; fi; \
	mkdir -p "$$tmp/engine"; \
	tar -xzf "$$tmp/wiki.tar.gz" --strip-components=1 -C "$$tmp/engine"; \
	rm -rf "$(WIKI_ENGINE)"; \
	mv "$$tmp/engine" "$(WIKI_ENGINE)"; \
	trap - EXIT INT TERM

reinstall-engine:
	@rm -rf "$(WIKI_ENGINE)"
	@$(MAKE) "$(WIKI_ENGINE)/scripts/serve.mjs"

clean:
	@rm -rf "$(BUILD_DIR)"

TYPST ?= typst
MANUAL_OUTPUT := $(BUILD_DIR)/bed-mount-prototype.pdf
MANUAL_RENDER_DIR := reference/venture-delta/files/heated-bed

.PHONY: manual-prototype
manual-prototype: $(MANUAL_OUTPUT)

$(MANUAL_OUTPUT): manual/prototype.typ manual/template.typ manual/chapters/bed-mount.typ \
		manual/assets/bed-mount-leaders.svg $(addprefix $(MANUAL_RENDER_DIR)/,4.webp 5.webp) Makefile
	@mkdir -p "$(@D)"
	$(TYPST) compile --root . "$<" "$@"

OPENSCAD ?= openscad
FRAME_TOOLS := .tools-src
FRAME_INSTALL := $(BUILD_DIR)/frame-tools
FRAME_MANIFESTS := $(FRAME_TOOLS)/package.json $(FRAME_TOOLS)/package-lock.json
FRAME_DEPS := $(FRAME_INSTALL)/node_modules/.installed

.PHONY: doc-assets
.DELETE_ON_ERROR:
FRAME_STLS := STL/frame/structural_corner_bracket_x6.stl STL/frame/frame_motor_x6.stl

doc-assets: assets/frame-three.mjs assets/three-LICENSE.txt assets/bottom-fixing-plate.stl assets/top-fixing-plate.stl STL/heated-bed/heated_bed_plate.dxf $(FRAME_STLS)

$(FRAME_STLS): %_x6.stl: %.scad Makefile
	$(OPENSCAD) --hardwarnings --export-format binstl -o "$@" "$<"

assets/bottom-fixing-plate.stl: .tools-src/bottom-fixing-plate.scad STL/lower/bottom_fixing_plate.dxf Makefile
	$(OPENSCAD) --hardwarnings --export-format binstl -o "$@" "$<"

assets/top-fixing-plate.stl: .tools-src/top-fixing-plate.scad STL/upper/top_fixing_plate.dxf Makefile
	$(OPENSCAD) --hardwarnings --export-format binstl -o "$@" "$<"

STL/heated-bed/heated_bed_plate.dxf: .tools-src/generate-heated-bed-dxf.mjs assets/heated-bed.mjs assets/frame-model.mjs assets/frame-three.mjs Makefile
	node "$<" "$@"

assets/frame-three.mjs: $(FRAME_TOOLS)/frame-three.mjs $(FRAME_MANIFESTS) | $(FRAME_DEPS)
	@mkdir -p "$(@D)"
	NODE_PATH="$(FRAME_INSTALL)/node_modules" "$(FRAME_INSTALL)/node_modules/.bin/esbuild" "$<" --bundle --format=esm --minify --outfile="$@"

assets/three-LICENSE.txt: $(FRAME_MANIFESTS) | $(FRAME_DEPS)
	@mkdir -p "$(@D)"
	cp "$(FRAME_INSTALL)/node_modules/three/LICENSE" "$@"

$(FRAME_DEPS): $(FRAME_MANIFESTS)
	@mkdir -p "$(FRAME_INSTALL)"
	cp $^ "$(FRAME_INSTALL)/"
	npm ci --prefix "$(FRAME_INSTALL)" --no-audit --no-fund
	@touch "$@"
