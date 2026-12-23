#!/usr/bin/env bash
# Birim testi: scripts/otomatik_pr.sh bot PR'ında vaka-dil testini başlatıyor, bekliyor ve sonra birleştiriyor mu. Ağ yok: gh taklit edilir, uzak depo yereldir.
# Kullanım (depo kökünde): bash scripts/test_otomatik_pr.sh
set -uo pipefail
BETIK="$(cd "$(dirname "$0")" && pwd)/otomatik_pr.sh"; G=$(mktemp -d); trap 'rm -rf "$G"' EXIT; gecti=0; kaldi=0
ok() { if eval "$1"; then gecti=$((gecti+1)); echo "ok   $2"; else kaldi=$((kaldi+1)); echo "FAIL $2"; cat "$G/cikti"; fi; }
mkdir "$G/bin"; cat > "$G/bin/gh" <<'S'
#!/usr/bin/env bash
a="$*"; echo "$a" >> "$KAYIT"
case "$a" in
  *dispatches*) [ "$SENARYO" != baslamaz ] || { echo "HTTP 403" >&2; exit 1; };;
  *actions/workflows/*runs*) n=$(grep -c 'event=workflow_dispatch' "$KAYIT"); [ "$n" -lt 3 ] || case "$SENARYO" in yesil) echo success;; kirmizi|kural) echo failure;; esac;;
  *"-X PUT"*merge*) [ "$SENARYO" != kural ] || { echo "Required status check \"vaka-dil\" is failing" >&2; exit 1; };;
  *"-X POST"*/pulls*) echo 7;;
esac
S
chmod +x "$G/bin/gh"
kos() { # senaryo
  rm -rf "$G/uzak" "$G/is"; git init -q --bare "$G/uzak"; git init -q -b main "$G/is"; ( cd "$G/is"; git config user.name t; git config user.email t@t; echo 1 > v; git add v; git commit -qm a; git remote add origin "$G/uzak"; echo "${2:-2}" > v
  KAYIT="$G/kayit"; : > "$KAYIT"; export KAYIT SENARYO="$1" GH_TOKEN=x GITHUB_REPOSITORY=o/r OTOPR_BEKLE=0 OTOPR_DENEME=0; PATH="$G/bin:$PATH" bash "$BETIK" otomatik/x "mesaj" "başlık" hayır v ) > "$G/cikti" 2>&1; KOD=$?; SHA=$(git -C "$G/uzak" rev-parse -q --verify otomatik/x 2>/dev/null || true); }
sira() { grep -n "$1" "$G/kayit" | head -1 | cut -d: -f1; }
kos yesil
ok '[ $KOD = 0 ] && grep -q "Test (vaka-dil-testleri.yml) geçti" "$G/cikti"' 'yeşil: test geçer, PR birleşir'
ok 'grep -q "vaka-dil-testleri.yml/dispatches -f ref=otomatik/x" "$G/kayit"' 'test PR dalında başlatılır'
ok '[ "$(sira dispatches)" -lt "$(sira "pulls/7/merge")" ] && [ "$(grep -c event=workflow_dispatch "$G/kayit")" = 3 ]' 'birleştirme, test bittikten sonra denenir'
ok 'grep -q "runs?head_sha=$SHA&" "$G/kayit" && grep -q "pulls/7/merge -f sha=$SHA" "$G/kayit"' 'test ve birleştirme aynı commit için'
kos kirmizi; ok '[ $KOD = 0 ] && grep -q "::warning::Test (vaka-dil-testleri.yml) sonucu: failure" "$G/cikti"' 'kırmızı, kural yok: uyarı yazılır, veri akışı sürer'
kos kural; ok '[ $KOD = 1 ] && grep -q "açık bırakıldı" "$G/cikti"' 'kırmızı, kontrol zorunlu: birleşmez, PR açık kalır, iş başarısız'
kos baslamaz; ok '[ $KOD = 0 ] && grep -q "başlatılamadı: HTTP 403" "$G/cikti"' 'test başlatılamazsa neden yazılır, birleştirme denenir'
kos askida; ok '[ $KOD = 0 ] && grep -q "süre doldu" "$G/cikti" && [ "$(grep -c event=workflow_dispatch "$G/kayit")" = 30 ]' 'test bitmezse sonsuz beklenmez'
kos yesil 1; ok '[ $KOD = 0 ] && [ ! -s "$G/kayit" ]' 'değişiklik yoksa PR da test de başlamaz'
echo; echo "$gecti geçti, $kaldi kaldı"; [ $kaldi = 0 ]
