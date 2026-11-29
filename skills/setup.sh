#!/usr/bin/env bash
# Enlaza únicamente asistentes elegidos; no instala skills ni sobrescribe archivos.
set -euo pipefail

usage() {
    printf '%s\n' \
        'Uso: bash skills/setup.sh [--claude] [--gemini] [--codex] [--copilot] [--all]' \
        '     bash skills/setup.sh --help' \
        'Sin argumentos: muestra esta ayuda sin modificar archivos.' \
        'Crea enlaces a skills/ y AGENTS.md; aplica instrucciones por scope para Claude y Gemini.' \
        'Requiere Bash y enlaces simbólicos reales. No sobrescribe destinos existentes.'
}

claude=false gemini=false codex=false copilot=false
if [[ $# -eq 0 ]]; then usage; exit 0; fi
for argument in "$@"; do
    case "$argument" in
        --claude) claude=true ;;
        --gemini) gemini=true ;;
        --codex) codex=true ;;
        --copilot) copilot=true ;;
        --all) claude=true; gemini=true; codex=true; copilot=true ;;
        --help) usage; exit 0 ;;
        *) printf 'Error: opción desconocida: %s\n' "$argument" >&2; exit 2 ;;
    esac
done

# Git Bash no debe sustituir symlinks por copias silenciosamente.
case "${OSTYPE:-}" in
    msys*) export MSYS="${MSYS:+$MSYS }winsymlinks:nativestrict" ;;
esac
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
if [[ ! -f "$ROOT/AGENTS.md" || -L "$ROOT/AGENTS.md" || ! -d "$ROOT/skills" || -L "$ROOT/skills" ]]; then
    printf '%s\n' 'Error: falta AGENTS.md raíz regular o skills/ no es un directorio real.' >&2
    exit 1
fi

sources=() destinations=()
add_link() { sources+=("$1"); destinations+=("$2"); }
if $claude; then add_link "$ROOT/skills" '.claude/skills'; fi
if $gemini; then add_link "$ROOT/skills" '.gemini/skills'; fi
if $codex; then
    add_link "$ROOT/skills" '.agents/skills'
    add_link "$ROOT/skills" '.codex/skills'
fi
if $copilot; then add_link "$ROOT/AGENTS.md" '.github/copilot-instructions.md'; fi
# Una sustitución de proceso ocultaría el estado de salida de find.
scope_list="$(mktemp)"
trap 'rm -f -- "$scope_list"' EXIT
if ! find "$ROOT" \( -name .git -o -name node_modules -o -name .venv -o -name skills -o -name .claude -o -name .gemini -o -name .agents -o -name .codex \) -prune -o -type f -name AGENTS.md -print0 > "$scope_list"; then
    printf '%s\n' 'Error: no se pudieron descubrir los ámbitos AGENTS.md.' >&2
    exit 1
fi
while IFS= read -r -d '' scope; do
    relative="${scope#"$ROOT/"}"
    parent="${relative%AGENTS.md}"
    if $claude; then add_link "$scope" "${parent}CLAUDE.md"; fi
    if $gemini; then add_link "$scope" "${parent}GEMINI.md"; fi
done < "$scope_list"

# Valida todos los destinos antes de crear directorios o enlaces.
for index in "${!destinations[@]}"; do
    relative="${destinations[$index]}"
    destination="$ROOT/$relative"
    parent="$(dirname -- "$destination")"
    while [[ "$parent" != "$ROOT" ]]; do
        if [[ -L "$parent" || ( -e "$parent" && ! -d "$parent" ) ]]; then
            printf 'Error: directorio de destino no seguro: %s\n' "${parent#"$ROOT/"}" >&2
            exit 1
        fi
        parent="$(dirname -- "$parent")"
    done
    if [[ -L "$destination" ]]; then
        if [[ "$(readlink -- "$destination")" != "${sources[$index]}" ]]; then
            printf 'Error: destino existente no gestionado: %s\n' "$relative" >&2
            exit 1
        fi
    elif [[ -e "$destination" ]]; then
        printf 'Error: destino existente no gestionado: %s\n' "$relative" >&2
        exit 1
    fi
done

for index in "${!destinations[@]}"; do
    destination="$ROOT/${destinations[$index]}"
    if [[ ! -L "$destination" ]]; then
        mkdir -p -- "$(dirname -- "$destination")"
        if ! ln -s -- "${sources[$index]}" "$destination"; then
            printf '%s\n' 'Error: no se pudo crear un symlink; comprueba los permisos. Puede haber enlaces parciales; revisa git status antes de reintentar.' >&2
            exit 1
        fi
        if [[ ! -L "$destination" ]]; then
            printf '%s\n' 'Error: el sistema no creó un symlink real; revisa el destino y los permisos.' >&2
            exit 1
        fi
    fi
    printf 'Enlace: %s\n' "${destinations[$index]}"
done
printf '%s\n' 'Configuración completada.'
