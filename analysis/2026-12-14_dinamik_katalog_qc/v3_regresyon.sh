#!/bin/bash
# NOT (PR #122 v3 incelemesi Ö6): Bu dosya 2026-12-20 koşusunun KAYDIDIR, taşınabilir bir betik değildir.
# Sabit yollar (/home/claude/eq-liveturkiye, /tmp/wt_main, /tmp/kok2, /tmp/lb) ve geniş "pkill -f http.server PORT"
# desenleri içerir; başka bir ortamda doğrudan çalışmaz. Aynı düzeni kurmak için: ref/ = main'in çalışma kopyası,
# D/ F/ H/ = PR'ın index.html kopyası, diğer dosyalar depoya bağ (bkz. betiklerin başlık yorumları).
# PR #122 v3 tam regresyon: ref = main index (1102799 = güncel main'in index.html'i), aday = ffe5516 (/home/claude/eq-liveturkiye)
R=/home/claude/eq-liveturkiye; M=/tmp/wt_main; NP=/opt/npm-tools/node_modules; O=/tmp/inceleme/v3; K=/tmp/kok2
export NODE_PATH=$NP LB=/tmp/lb
: > $O/durum.txt
for P in 8774 8775 8777 8791 8797 8772 8773; do pkill -f "http.server $P" ; done; sleep 1
echo "aday $(git -C $R rev-parse --short HEAD) index md5 $(md5sum < $R/index.html | cut -c1-8); D/F/H $(md5sum < $K/D/index.html | cut -c1-8); ref $(md5sum < $K/ref/index.html | cut -c1-8)" >> $O/durum.txt
cd $K && for P in 8774 8775 8777 8791; do (python3 -m http.server $P --bind 127.0.0.1 >/dev/null 2>&1 &); done; sleep 2
for P in 8774 8775 8777 8791; do echo "port $P ref sunulan md5 $(curl -s localhost:$P/ref/index.html | md5sum | cut -c1-8) D $(curl -s localhost:$P/D/index.html | md5sum | cut -c1-8)" >> $O/durum.txt; done
cd $R
for t in derinlik_zaman_regresyon:8775 harita_orneklem_regresyon:8774 fe_turkce_ad_regresyon:8777; do n=${t%%:*}; P=${t##*:};
  SP=$O/sp_esd PORT=$P timeout 1200 node scripts/tarayici/$n.js > $O/esd_$n.log 2>&1; echo "$n rc=$?" >> $O/durum.txt; done
for n in poster_anasok_adi_regresyon poster_baski_olcusu_regresyon poster_fe_bolge_regresyon poster_metin_baglam_regresyon poster_pdf_regresyon poster_yerlesim_regresyon; do
  SP=$O/sp_poster PORT=8791 timeout 1200 node scripts/tarayici/$n.js > $O/poster_$n.log 2>&1; echo "$n rc=$?" >> $O/durum.txt; done
for pair in "$M main" "$R pr"; do set -- $pair; pkill -f "http.server 8797"; sleep 1
  (cd $1 && exec python3 -m http.server 8797 --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 2
  echo "p30 $2 sunulan md5 $(curl -s localhost:8797/index.html | md5sum | cut -c1-8) dkKesmeSinifla=$(curl -s localhost:8797/index.html | grep -c dkKesmeSinifla) bolgeKatalogNedeni=$(curl -s localhost:8797/index.html | grep -c bolgeKatalogNedeni)" >> $O/durum.txt
  timeout 900 node scripts/tarayici/p30_yerel_b_dogrulama.js > $O/p30_$2.log 2>&1; echo "p30 $2 rc=$?" >> $O/durum.txt; cp /tmp/yb_js.json $O/yb_$2.json; done
pkill -f "http.server 8797"
(cd $R && python3 -m http.server 8773 --bind 127.0.0.1 >/dev/null 2>&1 &); (cd $R && python3 -m http.server 8772 --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 1
echo "tum sunulan md5 $(curl -s localhost:8773/index.html | md5sum | cut -c1-8)" >> $O/durum.txt
: > $O/tum_pr.txt
for t in scripts/tarayici/*.js; do n=$(basename $t .js); s=$(date +%s); out=$(SP=$O/sp_tum PORT=8773 timeout 420 node $t 2>&1); rc=$?
  echo "$n rc=$rc GECTI=$(echo "$out" | grep -c GEÇTİ) KALDI=$(echo "$out" | grep -c KALDI) t=$(( $(date +%s)-s ))s" >> $O/tum_pr.txt; done
for P in 8774 8775 8777 8791 8772 8773; do pkill -f "http.server $P"; done
echo BITTI >> $O/durum.txt
