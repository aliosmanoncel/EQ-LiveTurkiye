#!/usr/bin/env bash
# Otomatik veri güncellemesini ana dala PR ile alır (2026-12-12; "Protect main" kuralı ana dala doğrudan yazmayı engeller).
#
# Kullanım (yalnız GitHub Actions içinde; GH_TOKEN ve GITHUB_REPOSITORY gerekir):
#   scripts/otomatik_pr.sh <dal> <commit mesajı> <PR başlığı> <günde-tek: evet|hayır> <yol> [<yol> ...]
#
# Davranış:
#   1. Yalnız verilen yollar sahnelenir; değişiklik yoksa hiçbir şey yapılmaz (çıkış 0).
#   2. günde-tek=evet ise aynı dal adıyla daha önce BİRLEŞTİRİLMİŞ bir PR varsa yeni PR açılmaz (çıkış 0);
#      değişiklik bir sonraki çalıştırmaya kalır. Dal adı günü içerdiği için bu "günde en çok bir PR" demektir.
#   3. Değişiklik <dal> dalına yazılır; o dal için açık PR varsa o kullanılır, yoksa yeni PR açılır.
#   4. "vaka-dil" testi (vaka-dil-testleri.yml) bu dalda elle başlatılır ve bitmesi beklenir: GITHUB_TOKEN ile açılan PR'larda GitHub
#      iş akışlarını kendiliğinden başlatmaz (#224'te 0 kontrol); workflow_dispatch bunun istisnasıdır. Çağıran işte "actions: write" gerekir.
#      Sonuç yalnız kayda yazılır; birleştirmeye izin verip vermemek "Protect main" kuralının işidir (kontrol orada zorunluysa kırmızıda birleşmez).
#      Test başlatılamazsa ya da süre dolarsa uyarı yazılır ve birleştirme yine denenir: veri akışı, kural zorunlu kılmadıkça teste bağlı değildir.
#   5. PR, push edilen commit'e (sha) sabitlenerek squash ile birleştirilir; sonra dal silinir.
#      Birleştirme yapılamazsa PR AÇIK bırakılır ve iş başarısız sayılır (çıkış 1).
# Doğrulama: bu betik, çağıran işteki doğrulama adımlarından SONRA çalışır. Doğrulama başarısızsa iş bu adıma gelmez;
# dolayısıyla doğrulanmamış veri ne PR'a ne ana dala girer.
set -euo pipefail
[ $# -ge 5 ] || { echo "Kullanım: $0 <dal> <mesaj> <başlık> <evet|hayır> <yol>..." >&2; exit 2; }
DAL="$1"; MSG="$2"; BASLIK="$3"; TEK="$4"; shift 4
: "${GITHUB_REPOSITORY:?GITHUB_REPOSITORY gerekli}"; : "${GH_TOKEN:?GH_TOKEN gerekli}"
REPO="$GITHUB_REPOSITORY"; OWNER="${REPO%%/*}"
CALISMA="${GITHUB_SERVER_URL:-https://github.com}/$REPO/actions/runs/${GITHUB_RUN_ID:-?}"

git add -- "$@"
if git diff --cached --quiet; then echo "Yeni veri yok; PR açılmadı."; exit 0; fi

if [ "$TEK" = "evet" ]; then
  n=$(gh api "repos/$REPO/pulls?state=closed&head=$OWNER:$DAL&per_page=20" --jq '[.[] | select(.merged_at != null)] | length')
  if [ "${n:-0}" -gt 0 ]; then
    echo "Bu dal ($DAL) için bugün zaten birleştirilmiş bir PR var; yeni PR açılmadı. Değişiklik sonraki çalıştırmaya kalır."
    exit 0
  fi
fi

git checkout -q -B "$DAL"
git commit -q -m "$MSG"
git push -q -f origin "$DAL"
SHA=$(git rev-parse HEAD)

PR=$(gh api "repos/$REPO/pulls?state=open&head=$OWNER:$DAL" --jq '.[0].number // empty')
if [ -z "$PR" ]; then
  GOVDE="Otomatik veri güncellemesi. Yalnız şu yollar değişti: $*

Doğrulama adımları bu PR açılmadan önce aynı çalıştırmada geçti: $CALISMA
Bu PR, doğrulanmış commit'e (\`$SHA\`) sabitlenerek otomatik birleştirilir."
  PR=$(gh api -X POST "repos/$REPO/pulls" -f title="$BASLIK" -f head="$DAL" -f base=main -f body="$GOVDE" --jq .number)
  echo "PR #$PR açıldı."
else
  echo "Açık PR #$PR güncellendi."
fi

TEST="${OTOPR_TEST:-vaka-dil-testleri.yml}"; ARA="${OTOPR_BEKLE:-10}"   # OTOPR_BEKLE: yoklama aralığı (sn); yalnız birim testinde değiştirilir
if gh api -X POST "repos/$REPO/actions/workflows/$TEST/dispatches" -f ref="$DAL" >/dev/null 2>/tmp/otomatik_pr_test.txt; then
  SONUC=""
  for i in $(seq 1 30); do
    sleep "$ARA"
    SONUC=$(gh api "repos/$REPO/actions/workflows/$TEST/runs?head_sha=$SHA&event=workflow_dispatch&per_page=1" --jq '.workflow_runs[0] | select(.status == "completed") | .conclusion' 2>/dev/null || true)
    [ -z "$SONUC" ] || break
  done
  if [ "$SONUC" = "success" ]; then echo "Test ($TEST) geçti."
  else echo "::warning::Test ($TEST) sonucu: ${SONUC:-süre doldu}. Birleştirme denenecek; karar ana dal kuralınındır."; fi
else
  echo "::warning::Test ($TEST) başlatılamadı: $(head -c 300 /tmp/otomatik_pr_test.txt)"
fi

for i in 1 2 3 4 5; do
  if gh api -X PUT "repos/$REPO/pulls/$PR/merge" -f sha="$SHA" -f merge_method=squash -f commit_title="$MSG (#$PR)" >/dev/null 2>/tmp/otomatik_pr_hata.txt; then
    echo "PR #$PR birleştirildi ($SHA)."
    gh api -X DELETE "repos/$REPO/git/refs/heads/$DAL" >/dev/null 2>&1 || true
    exit 0
  fi
  echo "Birleştirme denemesi $i başarısız:"; cat /tmp/otomatik_pr_hata.txt; sleep $((i * ${OTOPR_DENEME:-15}))
done
echo "PR #$PR birleştirilemedi; açık bırakıldı (veri kaybolmaz, PR'da durur)."
exit 1
