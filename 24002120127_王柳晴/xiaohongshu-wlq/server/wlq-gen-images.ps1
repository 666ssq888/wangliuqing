# 图片本地化生成脚本（作者：王柳晴 wlq 24002120127 2026-12-06）
# 通过 trae text_to_image API 生成原创图片并下载到 public/assets/img/
$ErrorActionPreference = 'Continue'
# 用脚本自身位置定位项目根（避免中文路径在 PS5 无BOM下乱码）
$root = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $root "public\assets\img"
New-Item -ItemType Directory -Force $dir | Out-Null

$jobs = @(
  @("n-food-beef.jpg","chinese%20stir%20fried%20cured%20beef%20with%20dried%20chili%20on%20white%20plate%2C%20food%20photography","portrait_4_3"),
  @("n-eyeshadow.jpg","open%20eyeshadow%20palette%20makeup%20with%20mirror%2C%20beauty%20flatlay%20photography","portrait_4_3"),
  @("n-christmas.jpg","vienna%20christmas%20market%20at%20night%20with%20illuminated%20gothic%20church%2C%20festive%20lights","portrait_4_3"),
  @("n-sunset.jpg","misty%20sunset%20over%20lake%20with%20silhouette%20person%20in%20hat%2C%20moody%20landscape","portrait_4_3"),
  @("n-white-girl.jpg","portrait%20of%20young%20asian%20woman%20in%20white%20blouse%20with%20red%20ribbon%2C%20soft%20film%20look","portrait_4_3"),
  @("n-village.jpg","rustic%20stone%20village%20courtyard%20with%20laundry%2C%20cinematic%20film%20still","portrait_4_3"),
  @("n-car-couple.jpg","young%20couple%20smiling%20selfie%20inside%20car%2C%20candid%20warm%20photo","portrait_4_3"),
  @("n-cosplay.jpg","cosplay%20girl%20with%20green%20hair%20in%20red%20game%20costume%2C%20studio%20portrait","portrait_4_3"),
  @("n-bedroom.jpg","cozy%20modern%20bedroom%20with%20gray%20headboard%20and%20warm%20lamp%2C%20interior%20photography","portrait_4_3"),
  @("n-skincare.jpg","flatlay%20of%20coffee%20cup%20sunglasses%20and%20skincare%20on%20dark%20table%2C%20moody%20lifestyle","portrait_4_3"),
  @("n-lake-hike.jpg","hiker%20walking%20beside%20alpine%20lake%20with%20autumn%20mountains%2C%20outdoor%20photography","portrait_4_3"),
  @("n-convenience.jpg","convenience%20store%20shelf%20at%20night%2C%20warm%20yellow%20light","portrait_4_3"),
  @("n-poster.jpg","blue%20recruitment%20poster%20with%20doodle%20illustration%20and%20stars%2C%20flat%20design","portrait_4_3"),
  @("n-bbq.jpg","northeast%20china%20bbq%20skewer%20rice%20bowl%20with%20vermicelli%2C%20street%20food%20photography","portrait_4_3"),
  @("n-wardrobe.jpg","wardrobe%20corner%20with%20knit%20cardigan%20and%20canvas%20bags%2C%20clothing%20store%20display","portrait_4_3"),
  @("n-rent-room.jpg","bright%20apartment%20bedroom%20with%20bed%20and%20ceiling%20lamp%2C%20real%20estate%20photo","portrait_4_3"),
  @("g-bracelet.jpg","silver%20flower%20bracelet%20jewelry%20in%20pink%20gift%20box%2C%20product%20photography","portrait_4_3"),
  @("g-tissue.jpg","packs%20of%20facial%20tissue%20stacked%2C%20blue%20packaging%2C%20product%20photography","portrait_4_3"),
  @("g-comb.jpg","air%20cushion%20hair%20comb%20brush%2C%20pink%20background%2C%20product%20photography","portrait_4_3"),
  @("g-fabric.jpg","folded%20knit%20sweaters%20and%20scarves%20in%20beige%20tone%2C%20product%20photography","portrait_4_3"),
  @("g-lipstick.jpg","luxury%20lipstick%20and%20cosmetics%2C%20dark%20elegant%2C%20product%20photography","square"),
  @("g-plate.jpg","hand%20holding%20ceramic%20fruit%20plate%20with%20cute%20cartoon%20bear%20pattern","square"),
  @("g-phonecase.jpg","phone%20case%20with%20cute%20decorations%2C%20selfie%20vibe%2C%20cozy","portrait_4_3"),
  @("g-smarthome.jpg","smart%20home%20gadgets%20collage%20with%20robot%20vacuum%2C%20product%20photography","square"),
  @("a1.jpg","cute%20cartoon%20cat%20avatar%2C%20flat%20illustration","square"),
  @("a2.jpg","cute%20cartoon%20rabbit%20avatar%2C%20flat%20illustration","square"),
  @("a3.jpg","cartoon%20girl%20avatar%20with%20bangs%2C%20flat%20illustration","square"),
  @("a4.jpg","cute%20cartoon%20bear%20avatar%2C%20flat%20illustration","square"),
  @("a5.jpg","cartoon%20fox%20avatar%2C%20flat%20illustration","square"),
  @("a6.jpg","cartoon%20panda%20avatar%2C%20flat%20illustration","square"),
  @("a7.jpg","cartoon%20boy%20avatar%20with%20glasses%2C%20flat%20illustration","square"),
  @("a8.jpg","cartoon%20flower%20avatar%2C%20flat%20illustration","square"),
  @("a9.jpg","cartoon%20potato%20mascot%20with%20red%20hat%2C%20flat%20illustration","square"),
  @("a10.jpg","blue%20chat%20bubble%20icon%2C%20flat%20design","square"),
  @("a11.jpg","portrait%20avatar%20of%20young%20woman%2C%20soft%20light%2C%20closeup","square"),
  @("i-live.jpg","glossy%203d%20app%20icon%20of%20live%20stream%20heart%2C%20red%2C%20dark%20background","square"),
  @("i-night.jpg","glossy%203d%20app%20icon%20of%20magic%20planet%20with%20stars%2C%20purple%2C%20dark%20background","square"),
  @("i-shop.jpg","glossy%203d%20app%20icon%20of%20cute%20shop%20storefront%2C%20pink%2C%20dark%20background","square"),
  @("i-market.jpg","glossy%203d%20app%20icon%20of%20parcel%20box%2C%20orange%2C%20dark%20background","square"),
  @("i-pet.jpg","glossy%203d%20app%20icon%20of%20paper%20list%20with%20heart%2C%20pink%2C%20dark%20background","square"),
  @("i-order.jpg","glossy%203d%20app%20icon%20of%20order%20receipt%2C%20red%2C%20dark%20background","square"),
  @("i-cart.jpg","glossy%203d%20app%20icon%20of%20shopping%20cart%2C%20yellow%2C%20dark%20background","square"),
  @("i-coupon.jpg","glossy%203d%20app%20icon%20of%20discount%20tag%2C%20orange%2C%20dark%20background","square"),
  @("i-service.jpg","glossy%203d%20app%20icon%20of%20smile%20chat%20bubble%2C%20green%2C%20dark%20background","square"),
  @("i-foot.jpg","glossy%203d%20app%20icon%20of%20footprint%2C%20pink%2C%20dark%20background","square")
)

$ok = 0; $fail = @()
foreach ($j in $jobs) {
  $f = Join-Path $dir $j[0]
  if (Test-Path $f) { $ok++; continue }
  $url = "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=$($j[1])&image_size=$($j[2])"
  & curl.exe -sSL --max-time 90 -o $f $url 2>$null
  if ((Test-Path $f) -and ((Get-Item $f).Length -gt 3000)) { $ok++; Write-Host "OK $($j[0])" } else { $fail += $j[0]; Write-Host "FAIL $($j[0])" }
}
Write-Host "== done ok=$ok fail=$($fail.Count) =="; $fail -join ","
