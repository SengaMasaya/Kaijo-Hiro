// 右クリックメニューの項目
// targets はページ内で解除する対象。2 つ以上の項目があると、Chrome が「解錠ひろ」のサブメニューにまとめて表示する
const MENU_ITEMS = [
  { id: "unlockAll", title: "🔓 すべて解錠する（disabled・readonly）", targets: ["disabled", "readonly"] },
  { id: "separatorAfterAll", type: "separator" },
  { id: "removeDisabled", title: "🔓 disabled属性を解錠する", targets: ["disabled"] },
  { id: "removeReadonly", title: "🔓 readonly属性を解錠する", targets: ["readonly"] }
];

// 拡張機能がインストール・更新された時にコンテキストメニューを登録
chrome.runtime.onInstalled.addListener(() => {
  // 更新前の項目が残っていると同じ id で作成できないため、いったんすべて消してから作り直す
  chrome.contextMenus.removeAll(() => {
    MENU_ITEMS.forEach(({ id, title, type = "normal" }) => {
      const properties = { id, type, contexts: ["all"] };
      if (title) properties.title = title;
      chrome.contextMenus.create(properties);
    });
  });
});

// メニューがクリックされた時の処理
chrome.contextMenus.onClicked.addListener((info, tab) => {
  const item = MENU_ITEMS.find((menuItem) => menuItem.id === info.menuItemId);
  if (!item || !item.targets || !tab || !tab.id) return;

  // 現在のタブに対して、選ばれた属性を解除する関数を実行
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: unlockElements,
    args: [item.targets]
  }).catch((error) => {
    // chrome:// のページやウェブストアなど、スクリプトを実行できないページでは何もしない
    console.warn("解錠できませんでした:", error);
  });
});

// ページ内で実行される関数（ページに注入されるため、この関数の外の変数は使えない）
// targets: 解除する属性の配列（"disabled" / "readonly"）
function unlockElements(targets) {
  // 解除した要素の数（属性名 → 個数）
  const counts = {};

  if (targets.includes("disabled")) {
    // disabled 属性を持つ要素をすべて取得
    const disabledElements = document.querySelectorAll('[disabled]');

    disabledElements.forEach(element => {
      // disabled 属性を削除
      element.removeAttribute('disabled');
      // JSのプロパティとしての disabled も false にする
      element.disabled = false;
    });

    // 一部のサイトで使われている、見た目だけdisabledにするクラス(Bootstrapなど)も解除
    const disabledClasses = document.querySelectorAll('.disabled');
    disabledClasses.forEach(element => {
      element.classList.remove('disabled');
    });

    counts.disabled = disabledElements.length;
  }

  if (targets.includes("readonly")) {
    // readonly 属性を持つ要素をすべて取得
    const readonlyElements = document.querySelectorAll('[readonly]');

    readonlyElements.forEach(element => {
      // readonly 属性を削除
      element.removeAttribute('readonly');
      // JSのプロパティとしての readOnly も false にする
      element.readOnly = false;
    });

    counts.readonly = readonlyElements.length;
  }

  // --- ここからトースト通知の表示処理 ---

  // 1 種類だけなら「3 個の要素の disabled を解除しました。」、
  // 複数なら「disabled を 3 個、readonly を 2 個解除しました。」と表示する
  const entries = Object.entries(counts);
  const message = entries.length === 1
    ? `${entries[0][1]} 個の要素の ${entries[0][0]} を解除しました。`
    : `${entries.map(([name, count]) => `${name} を ${count} 個`).join('、')}解除しました。`;

  // トースト用の要素を作成
  const toast = document.createElement('div');
  toast.textContent = message;

  // トーストのデザインと位置（画面右上）を設定
  Object.assign(toast.style, {
    position: 'fixed',
    top: '20px',
    right: '20px',
    backgroundColor: '#323232', // 背景色（ダークグレー）
    color: '#ffffff',           // 文字色（白）
    padding: '12px 20px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)', // 軽い影をつけて浮き上がらせる
    zIndex: '2147483647',       // ページ内のどの要素よりも最前面に表示
    fontSize: '14px',
    fontFamily: 'sans-serif',
    transition: 'opacity 0.5s ease', // ふんわり消えるアニメーション用
    pointerEvents: 'none'       // 通知の下にあるボタンなどをクリックできるようにする
  });

  // ページにトーストを追加して表示
  document.body.appendChild(toast);

  // 3秒後にふんわり消して、完全に消えたらHTMLから削除する
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      toast.remove();
    }, 500); // アニメーション時間(0.5秒)待ってから削除
  }, 3000); // 3000ミリ秒 = 3秒表示
}
