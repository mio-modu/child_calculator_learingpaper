/* ==========================================================================
   billing.js — 1회 결제 어댑터
   --------------------------------------------------------------------------
   무료 설치 + 인앱 1회 결제. 구독·광고·확률형 보상은 넣지 않는다.
   결제 수단은 환경마다 다르므로 여기서 한 겹 감싼다.

     play  구글 플레이 인앱 결제 (안드로이드 빌드).
           cordova-plugin-purchase(v13) 가 붙어 있을 때만 동작한다.
     web   웹 결제. 아직 연결하지 않았다 — 결제창을 띄우지 않고 안내만 한다.
           (연결 전에 '된다'고 말하지 않는다. 가짜 결제 화면을 만들지 않는다.)
     dev   개발·검수용 해금. localhost 또는 ?dev=1 에서만 보인다.
           화면에 '개발용'이라고 표시한다. 배포본에서는 나타나지 않는다.

   영수증 검증은 서버에서 한다 (server/api/verify.js). 클라이언트 판단만으로
   영구 해금하지 않는 것이 원칙이고, 지금은 플레이 플러그인의 검증 결과를 받는다.
   ========================================================================== */
(function (w) {
  'use strict';

  var PRODUCT_ID = 'unlock_all_chapters';   // 인앱 1회 결제 (비소모성)
  var BASE_PRICE = '5,900원';

  function isDevHost() {
    try {
      var h = w.location.hostname;
      return /[?&]dev=1/.test(w.location.search) ||
             h === 'localhost' || h === '127.0.0.1' || h === '' ||
             w.location.protocol === 'file:';
    } catch (e) { return false; }
  }

  function playStore() {
    // cordova-plugin-purchase v13: window.CdvPurchase.store
    return (w.CdvPurchase && w.CdvPurchase.store) ? w.CdvPurchase.store : null;
  }

  function provider() {
    if (playStore()) return 'play';
    if (isDevHost()) return 'dev';
    return 'web';
  }

  function priceText() {
    var s = playStore();
    if (s) {
      try {
        var p = s.get(PRODUCT_ID);
        var o = p && p.getOffer && p.getOffer();
        if (o && o.pricingPhases && o.pricingPhases[0] && o.pricingPhases[0].price) {
          return o.pricingPhases[0].price;     // 스토어가 주는 실제 표시가
        }
      } catch (e) {}
    }
    return BASE_PRICE;
  }

  /* 결과: { ok:true } | { ok:false, reason:'cancel'|'unavailable'|'error', msg } */
  function buy(cb) {
    var p = provider();

    if (p === 'dev') {
      State.unlock('dev-unlock');
      cb({ ok: true, dev: true });
      return;
    }

    if (p === 'web') {
      cb({ ok: false, reason: 'unavailable',
           msg: '웹에서는 아직 결제를 받지 않아요. 안드로이드 앱에서 열 수 있어요.' });
      return;
    }

    var store = playStore();
    try {
      var product = store.get(PRODUCT_ID);
      var offer = product && product.getOffer && product.getOffer();
      if (!offer) { cb({ ok: false, reason: 'unavailable', msg: '상품 정보를 불러오지 못했어요.' }); return; }
      store.order(offer).then(function (err) {
        if (err) {
          var cancelled = err.code === w.CdvPurchase.ErrorCode.PAYMENT_CANCELLED;
          cb({ ok: false, reason: cancelled ? 'cancel' : 'error', msg: err.message || '결제가 끝나지 않았어요.' });
        }
        /* 성공은 아래 initialize() 의 approved/verified 콜백에서 처리한다 */
      });
    } catch (e) {
      cb({ ok: false, reason: 'error', msg: '결제를 시작할 수 없었어요.' });
    }
  }

  function restore(cb) {
    var store = playStore();
    if (!store) {
      cb({ ok: false, reason: 'unavailable', msg: '이 환경에서는 복원할 것이 없어요.' });
      return;
    }
    store.restorePurchases().then(function () {
      cb({ ok: !!State.get().unlocked });
    }, function () {
      cb({ ok: false, reason: 'error', msg: '복원에 실패했어요.' });
    });
  }

  /* 앱 시작 시 한 번. 플러그인이 없으면 아무 일도 하지 않는다 */
  function init(onUnlocked) {
    var store = playStore();
    if (!store) return;
    var CP = w.CdvPurchase;
    store.register([{ id: PRODUCT_ID, type: CP.ProductType.NON_CONSUMABLE, platform: CP.Platform.GOOGLE_PLAY }]);
    store.when()
      .approved(function (tx) { tx.verify(); })
      .verified(function (receipt) {
        State.unlock(PRODUCT_ID);
        receipt.finish();
        if (onUnlocked) onUnlocked();
      });
    store.initialize([CP.Platform.GOOGLE_PLAY]);
  }

  w.Billing = {
    PRODUCT_ID: PRODUCT_ID,
    provider: provider, priceText: priceText,
    buy: buy, restore: restore, init: init
  };
})(window);
