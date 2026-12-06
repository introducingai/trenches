#!/usr/bin/env bash
# Run from deploy/vm on the Docker Compose host.
set -euo pipefail
action=${1:?use upgrade or rollback}
backup=${2:?provide an absolute backup directory}
[[ "$backup" = /* && -f compose.yaml && -f .env ]]
compose=(docker compose -f compose.yaml)
case "$action" in
upgrade)
  [[ ! -e "$backup" ]]
  mkdir -m 700 "$backup"
  git rev-parse HEAD > "$backup/release"
  for service in field storefront; do
    cid=$("${compose[@]}" ps -q "$service")
    image=$(docker inspect --format '{{.Image}}' "$cid")
    docker image tag "$image" "trenches-rollback-$service:$(basename "$backup")"
  done
  cat > "$backup/images.yaml" <<YAML
services:
  field:
    image: trenches-rollback-field:$(basename "$backup")
  storefront:
    image: trenches-rollback-storefront:$(basename "$backup")
YAML
  "${compose[@]}" build field storefront
  "${compose[@]}" stop field
  # Offline VACUUM INTO includes committed WAL pages in a standalone database.
  "${compose[@]}" run --rm --no-deps --user 0 -v "$backup:/backup" field node --input-type=module -e '
    import {DatabaseSync} from "node:sqlite";
    const src=new DatabaseSync("/data/field.sqlite",{readOnly:true});
    if(src.prepare("PRAGMA user_version").get().user_version!==3)throw Error("Expected schema 3");
    src.prepare("VACUUM INTO ?").run("/backup/field.sqlite");src.close();
    const copy=new DatabaseSync("/backup/field.sqlite",{readOnly:true});
    if(copy.prepare("PRAGMA integrity_check").get().integrity_check!=="ok")throw Error("Backup failed integrity check");
    copy.close();'
  (cd "$backup" && sha256sum field.sqlite > SHA256SUMS)
  "${compose[@]}" up -d --no-deps --no-build field storefront
  ready=false
  for attempt in {1..30}; do
    if "${compose[@]}" exec -T field node -e 'fetch("http://127.0.0.1:3000/api/state").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'; then ready=true; break; fi
    sleep 2
  done
  "$ready"
  "${compose[@]}" exec -T field node --input-type=module -e '
    import {DatabaseSync} from "node:sqlite";
    const db=new DatabaseSync("/data/field.sqlite",{readOnly:true});
    if(db.prepare("PRAGMA user_version").get().user_version!==4)throw Error("Expected schema 4");
    const rows=db.prepare("SELECT state,count(*) AS collections FROM strata_collection GROUP BY state").all();
    console.log(rows);
    const r=await fetch("http://127.0.0.1:3000/api/state");if(!r.ok)throw Error("Field HTTP "+r.status);'
  ;;
rollback)
  (cd "$backup" && sha256sum -c SHA256SUMS)
  "${compose[@]}" stop field storefront
  "${compose[@]}" run --rm --no-deps --user 0 -v "$backup:/backup:ro" field node --input-type=module -e '
    import {DatabaseSync} from "node:sqlite";
    import {statSync,chownSync,chmodSync,renameSync,rmSync} from "node:fs";
    const path="/data/field.sqlite", staged=path+".restore-"+Date.now(), meta=statSync(path);
    const db=new DatabaseSync("/backup/field.sqlite",{readOnly:true});
    if(db.prepare("PRAGMA user_version").get().user_version!==3)throw Error("Wrong backup");
    db.prepare("VACUUM INTO ?").run(staged);db.close();
    chownSync(staged,meta.uid,meta.gid);chmodSync(staged,meta.mode & 511);
    const current=new DatabaseSync(path);
    if(current.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get().busy)throw Error("Database is busy");
    current.close();
    for(const ext of ["-wal","-shm"])rmSync(path+ext,{force:true});
    renameSync(staged,path);'
  "${compose[@]}" -f "$backup/images.yaml" up -d --no-deps --no-build --pull never field storefront
  ;;
*) exit 2 ;;
esac
