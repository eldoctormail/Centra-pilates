#!/bin/sh
# Funciones compartidas por los scripts de instalación (ensayo, producción,
# copias). Se cargan con:  . "$DEPLOY/scripts/comun.sh"
# Usan $SB (carpeta de Supabase), $DEPLOY (carpeta deploy/) y POCA_MEMORIA.

# Pone CLAVE=valor en un .env: reemplaza la línea si está y la agrega si no.
poner() {
  archivo="$1"; clave="$2"; valor="$3"
  if grep -qE "^$clave=" "$archivo"; then
    tmp="$(mktemp)"
    awk -v c="$clave" -v v="$valor" 'BEGIN{FS=OFS="="} $1==c {print c "=" v; next} {print}' "$archivo" > "$tmp"
    cat "$tmp" > "$archivo"; rm -f "$tmp"
  else
    printf '%s=%s\n' "$clave" "$valor" >> "$archivo"
  fi
}

leer() { grep -E "^$2=" "$1" | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }

# ¿La memoria que tiene Docker es menos de 12 GB? (Raspberry Pi de 8 GB, o el
# Mac con Docker Desktop, que le da a Docker solo una parte). Se mide la RAM,
# no la swap: compilar con Supabase andando y la swap a full tarda horas.
calcular_memoria() {
  MEM_B="$(docker info --format '{{.MemTotal}}' 2>/dev/null || true)"
  if [ -z "$MEM_B" ] && [ -r /proc/meminfo ]; then
    MEM_B=$(( $(awk '/^MemTotal:/ {print $2}' /proc/meminfo) * 1024 ))
  fi
  POCA_MEMORIA=$([ "${MEM_B:-0}" -lt 12000000000 ] && echo si || echo no)
}

# Fecha y hora con zona, igual en Linux y en el Mac (sin `date -I`).
ahora_iso() { date +%Y-%m-%dT%H:%M:%S%z; }

# Compila la imagen de la app. Con poca memoria, con Supabase parado.
# Con APP_IMAGE en deploy/.env no compila: descarga la que compiló GitHub.
compilar() {
  imagen="$(grep -E '^APP_IMAGE=' "$DEPLOY/.env" 2>/dev/null | tail -n 1 | cut -d= -f2-)"
  if [ -n "$imagen" ]; then
    echo "→ Descargando la app ($imagen)"
    (cd "$DEPLOY" && docker compose pull app)
    return
  fi
  if [ "${POCA_MEMORIA:-no}" = si ]; then
    echo "→ Poca memoria: Supabase se para mientras compila la app"
    (cd "$DEPLOY" && docker compose stop app) >/dev/null 2>&1 || true
    (cd "$SB" && docker compose stop)
  fi
  echo "→ Compilando la app"
  (cd "$DEPLOY" && docker compose build app)
}

# Espera a que la base de Supabase conteste.
esperar_supabase() {
  i=0
  until docker exec supabase-db pg_isready -U postgres -q 2>/dev/null; do
    i=$((i + 1)); [ $i -gt 120 ] && { echo "Supabase no levantó. Mirá: cd $SB && docker compose ps"; exit 1; }
    sleep 2
  done
}

# ¿Algo de Centra o de Supabase escucha hacia afuera? Solo avisa (no frena):
# con dominio, todo tiene que entrar por el túnel. Mira lo que publicó Docker,
# que se salta el firewall del sistema (ufw).
puertos_abiertos() {
  abiertos="$(docker ps --format '{{.Names}} {{.Ports}}' 2>/dev/null \
    | tr ',' '\n' | grep -E '(0\.0\.0\.0|\[?::\]?):(3000|5432|6543|8000|8443)->' || true)"
  [ -z "$abiertos" ] && { echo "→ Puertos: nada abierto hacia afuera"; return; }
  echo "  ⚠ Siguen abiertos hacia afuera (cualquiera que llegue a la IP del servidor los ve):"
  echo "$abiertos" | sed 's/^/      /'
  echo "    Revisá deploy/PRODUCCION.md, «Cerrar los puertos»."
}

# `ports: !override` (docker-compose.tentare.yml) necesita Compose 2.24.4 o más
# nuevo. Con uno viejo, Supabase no arranca: mejor decirlo antes.
compose_al_dia() {
  v="$(docker compose version --short 2>/dev/null | sed 's/^v//')"
  [ -n "$v" ] || return 0
  menor="$(printf '%s\n2.24.4\n' "$v" | sort -t. -k1,1n -k2,2n -k3,3n | head -1)"
  [ "$menor" = "2.24.4" ] && return 0
  echo "Docker Compose $v es muy viejo: hace falta 2.24.4 o más nuevo (actualizá Docker)."
  exit 1
}
