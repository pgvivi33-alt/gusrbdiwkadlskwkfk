import firebaseConfig from '../../firebase-applet-config.json';

export function buildSingleHtmlContent(): string {
  const safeConfigJson = JSON.stringify(
    {
      projectId: firebaseConfig.projectId,
      appId: firebaseConfig.appId,
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
    },
    null,
    2
  );

  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>분실물 관리 및 보관 기한 계산기</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Noto+Sans+KR:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --border-strong: #cbd5e1;
      --text: #0f172a;
      --text-muted: #475569;
      --text-subtle: #64748b;
      --primary: #1d4ed8;
      --primary-hover: #1e40af;
      --emerald: #047857;
      --crimson: #dc2626;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Plus Jakarta Sans', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    .mono {
      font-family: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
      font-variant-numeric: tabular-nums;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 24px;
    }
    .topbar {
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 32px;
    }
    .brand {
      font-size: 17px;
      font-weight: 700;
      color: var(--text);
      text-decoration: none;
      white-space: nowrap;
    }
    .nav {
      display: flex;
      gap: 24px;
      font-size: 14px;
      font-weight: 500;
    }
    .nav a {
      color: var(--text-muted);
      text-decoration: none;
      white-space: nowrap;
    }
    .nav a:hover { color: var(--text); }
    main {
      padding: 32px 0 64px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
    }
    .kpi-label {
      font-size: 13px;
      color: var(--text-subtle);
      margin: 0;
    }
    .kpi-value {
      font-size: 26px;
      font-weight: 700;
      margin: 6px 0 0;
    }
    .workspace-grid {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 24px;
      align-items: start;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 16px;
      border-bottom: 1px solid #f1f5f9;
      margin-bottom: 20px;
    }
    h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 600;
    }
    .subtitle {
      margin: 4px 0 0;
      font-size: 13px;
      color: var(--text-muted);
    }
    .form-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr) auto;
      gap: 12px;
      align-items: end;
    }
    .form-stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    label {
      display: block;
      font-size: 13px;
      font-weight: 500;
      color: #334155;
      margin-bottom: 6px;
    }
    input[type="text"], input[type="date"], input[type="number"] {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      font-size: 14px;
      font-family: inherit;
      color: var(--text);
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: 8px;
    }
    input:focus {
      outline: 2px solid var(--primary);
      outline-offset: -1px;
    }
    button {
      height: 40px;
      padding: 0 16px;
      font-size: 14px;
      font-weight: 500;
      font-family: inherit;
      border: 0;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn-primary {
      background: var(--primary);
      color: #ffffff;
    }
    .btn-primary:hover { background: var(--primary-hover); }
    .btn-dark {
      background: var(--text);
      color: #ffffff;
      width: 100%;
    }
    .btn-dark:hover { background: #1e293b; }
    .btn-return {
      height: 30px;
      padding: 0 12px;
      font-size: 12px;
      background: #eff6ff;
      color: var(--primary);
      border: 1px solid #bfdbfe;
    }
    .btn-return:hover { background: #dbeafe; }
    .btn-ghost {
      height: 34px;
      padding: 0 12px;
      font-size: 13px;
      background: #f1f5f9;
      color: var(--text);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    th {
      text-align: left;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      background: #f8fafc;
      padding: 10px 14px;
      border-bottom: 1px solid var(--border);
    }
    td {
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
    }
    .status-stored { color: var(--emerald); font-weight: 600; }
    .status-returned { color: var(--text-subtle); font-weight: 500; }
    .status-transfer { color: var(--crimson); font-weight: 700; }
    .error-msg {
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 13px;
    }
    .result-box {
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
    }
    .result-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 14px;
    }
    .result-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      padding-top: 12px;
      border-top: 1px solid #f1f5f9;
    }
    .empty {
      text-align: center;
      padding: 36px 16px;
      color: var(--text-subtle);
      font-size: 14px;
    }
    @media (max-width: 960px) {
      .workspace-grid, .form-grid-3, .kpi-grid {
        grid-template-columns: 1fr;
      }
      .nav { display: none; }
    }
  </style>
</head>
<body>
  <header>
    <div class="container topbar">
      <a href="#top" class="brand">분실물 관리 대장</a>
      <nav class="nav">
        <a href="#register-card">분실물 등록</a>
        <a href="#list-card">보관 목록</a>
        <a href="#calc-card">보관 기한 계산기</a>
      </nav>
      <div id="auth-controls">
        <button id="auth-btn" type="button" class="btn-primary">Google 로그인</button>
      </div>
    </div>
  </header>

  <main id="top" class="container">
    <div class="kpi-grid">
      <div class="card">
        <p class="kpi-label">전체 등록 건수</p>
        <p id="kpi-total" class="kpi-value mono">0</p>
      </div>
      <div class="card">
        <p class="kpi-label">보관중</p>
        <p id="kpi-stored" class="kpi-value mono" style="color: var(--emerald);">0</p>
      </div>
      <div class="card">
        <p class="kpi-label">반환 완료</p>
        <p id="kpi-returned" class="kpi-value mono" style="color: var(--text-muted);">0</p>
      </div>
    </div>

    <div class="workspace-grid">
      <div class="stack">
        <section id="register-card" class="card">
          <div class="card-header">
            <div>
              <h2>분실물 등록</h2>
              <p class="subtitle">물품명, 분류, 발견 장소를 입력하면 상태가 ‘보관중’으로 Firebase(Firestore)에 저장됩니다.</p>
            </div>
          </div>

          <form id="register-form" class="form-grid-3">
            <div>
              <label for="item-name">물품명</label>
              <input id="item-name" type="text" maxlength="120" placeholder="예: 검정색 가죽 지갑" required />
            </div>
            <div>
              <label for="item-category">분류</label>
              <input id="item-category" type="text" maxlength="60" list="cat-suggestions" placeholder="예: 지갑/카드" required />
              <datalist id="cat-suggestions">
                <option value="전자기기"></option>
                <option value="지갑/카드"></option>
                <option value="의류/잡화"></option>
                <option value="열쇠/소지품"></option>
                <option value="서류/도서"></option>
                <option value="기타"></option>
              </datalist>
            </div>
            <div>
              <label for="found-location">발견 장소</label>
              <input id="found-location" type="text" maxlength="120" placeholder="예: 본관 1층 로비" required />
            </div>
            <div>
              <button type="submit" class="btn-primary">등록하기</button>
            </div>
          </form>
          <div id="register-error" class="error-msg" style="display: none;"></div>
        </section>

        <section id="list-card" class="card" style="padding: 0; overflow: hidden;">
          <div style="padding: 20px 24px; border-bottom: 1px solid #f1f5f9;">
            <h2>분실물 목록</h2>
          </div>
          <div id="list-body">
            <div class="empty">Google 계정으로 로그인하면 Firestore에 저장된 분실물 목록이 표시됩니다.</div>
          </div>
        </section>
      </div>

      <section id="calc-card" class="card">
        <div class="card-header">
          <div>
            <h2>보관 기한 계산기</h2>
            <p class="subtitle">경과일 = 기준일 − 습득일 기준으로 이관 대상 여부를 판정합니다.</p>
          </div>
        </div>

        <form id="calc-form" class="form-stack">
          <div>
            <label for="calc-found-date">습득일</label>
            <input id="calc-found-date" type="date" class="mono" required />
          </div>
          <div>
            <label for="calc-base-date">기준일</label>
            <input id="calc-base-date" type="date" class="mono" required />
          </div>
          <div>
            <label for="calc-retention-days">보관 기한(일)</label>
            <input id="calc-retention-days" type="number" min="1" step="1" value="7" class="mono" required />
          </div>
          <button type="submit" class="btn-dark">계산하기</button>
        </form>

        <div id="calc-error" class="error-msg" style="display: none;"></div>
        <div id="calc-result" class="result-box" style="display: none;"></div>
      </section>
    </div>
  </main>

  <script type="module">
    import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
    import {
      getAuth,
      GoogleAuthProvider,
      onAuthStateChanged,
      signInWithPopup,
      signOut,
    } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
    import {
      getFirestore,
      collection,
      doc,
      getDocFromServer,
      addDoc,
      updateDoc,
      query,
      where,
      limit,
      onSnapshot,
      serverTimestamp,
    } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

    const firebaseConfig = ${safeConfigJson};
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    const googleProvider = new GoogleAuthProvider();

    function handleFirestoreError(error, operationType, path) {
      const errInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
          userId: auth.currentUser?.uid,
          email: auth.currentUser?.email,
          emailVerified: auth.currentUser?.emailVerified,
        },
        operationType,
        path,
      };
      console.error('Firestore Error:', JSON.stringify(errInfo));
      throw new Error(JSON.stringify(errInfo));
    }

    getDocFromServer(doc(db, 'test', 'connection')).catch((err) => {
      if (err?.message?.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    });

    const authBtn = document.getElementById('auth-btn');
    const authControls = document.getElementById('auth-controls');
    const registerForm = document.getElementById('register-form');
    const registerError = document.getElementById('register-error');
    const listBody = document.getElementById('list-body');
    const kpiTotal = document.getElementById('kpi-total');
    const kpiStored = document.getElementById('kpi-stored');
    const kpiReturned = document.getElementById('kpi-returned');

    let currentUser = null;
    let unsubscribeItems = null;

    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    function showRegisterError(msg) {
      registerError.textContent = msg;
      registerError.style.display = msg ? 'block' : 'none';
    }

    function renderItems(items) {
      const total = items.length;
      const stored = items.filter((i) => i.status === '보관중').length;
      const returned = items.filter((i) => i.status === '반환 완료').length;
      kpiTotal.textContent = String(total);
      kpiStored.textContent = String(stored);
      kpiReturned.textContent = String(returned);

      if (items.length === 0) {
        listBody.innerHTML = '<div class="empty">등록된 분실물이 없습니다. 위 입력칸에서 첫 분실물을 등록해 보세요.</div>';
        return;
      }

      const rows = items.map((item) => {
        const isStored = item.status === '보관중';
        const statusHtml = isStored
          ? '<span class="status-stored">보관중</span>'
          : '<span class="status-returned">반환 완료</span>';
        const actionHtml = isStored
          ? '<button type="button" class="btn-return" data-return-id="' + escapeHtml(item.id) + '">반환 완료</button>'
          : '<span style="font-size:12px;color:#64748b;">처리 완료</span>';
        return (
          '<tr>' +
            '<td style="font-weight:500;">' + escapeHtml(item.itemName) + '</td>' +
            '<td style="color:#475569;">' + escapeHtml(item.category) + '</td>' +
            '<td style="color:#475569;">' + escapeHtml(item.foundLocation) + '</td>' +
            '<td>' + statusHtml + '</td>' +
            '<td style="text-align:right;">' + actionHtml + '</td>' +
          '</tr>'
        );
      }).join('');

      listBody.innerHTML =
        '<div style="overflow-x:auto;">' +
          '<table>' +
            '<thead><tr><th>물품명</th><th>분류</th><th>발견 장소</th><th>상태</th><th style="text-align:right;">처리</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>';

      listBody.querySelectorAll('[data-return-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const itemId = btn.getAttribute('data-return-id');
          if (!itemId || !currentUser) return;
          btn.disabled = true;
          try {
            await updateDoc(doc(db, 'lostItems', itemId), {
              status: '반환 완료',
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            btn.disabled = false;
            showRegisterError('상태 변경에 실패했습니다.');
            handleFirestoreError(error, 'update', 'lostItems/' + itemId);
          }
        });
      });
    }

    onAuthStateChanged(auth, (user) => {
      currentUser = user;
      if (unsubscribeItems) {
        unsubscribeItems();
        unsubscribeItems = null;
      }

      if (user) {
        authControls.innerHTML =
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="font-size:13px;color:#475569;">' + escapeHtml(user.email || '로그인됨') + '</span>' +
            '<button id="logout-btn" type="button" class="btn-ghost">로그아웃</button>' +
          '</div>';
        document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

        const q = query(
          collection(db, 'lostItems'),
          where('ownerId', '==', user.uid),
          limit(100)
        );
        unsubscribeItems = onSnapshot(
          q,
          (snapshot) => {
            const items = snapshot.docs.map((d) => {
              const data = d.data();
              const ms = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
              return { id: d.id, ...data, createdAtMs: ms };
            });
            items.sort((a, b) => b.createdAtMs - a.createdAtMs);
            renderItems(items);
          },
          (error) => {
            handleFirestoreError(error, 'list', 'lostItems');
          }
        );
      } else {
        authControls.innerHTML = '<button id="auth-btn" type="button" class="btn-primary">Google 로그인</button>';
        document.getElementById('auth-btn').addEventListener('click', () => signInWithPopup(auth, googleProvider));
        kpiTotal.textContent = '0';
        kpiStored.textContent = '0';
        kpiReturned.textContent = '0';
        listBody.innerHTML = '<div class="empty">Google 계정으로 로그인하면 Firestore에 저장된 분실물 목록이 표시됩니다.</div>';
      }
    });

    if (authBtn) {
      authBtn.addEventListener('click', () => signInWithPopup(auth, googleProvider));
    }

    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      showRegisterError('');
      if (!currentUser) {
        showRegisterError('분실물을 Firestore에 저장하려면 먼저 Google 로그인을 해주세요.');
        return;
      }
      const itemName = document.getElementById('item-name').value.trim().slice(0, 120);
      const category = document.getElementById('item-category').value.trim().slice(0, 60);
      const foundLocation = document.getElementById('found-location').value.trim().slice(0, 120);
      if (!itemName || !category || !foundLocation) {
        showRegisterError('물품명, 분류, 발견 장소를 모두 입력해 주세요.');
        return;
      }
      try {
        await addDoc(collection(db, 'lostItems'), {
          itemName,
          category,
          foundLocation,
          status: '보관중',
          ownerId: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        registerForm.reset();
      } catch (error) {
        showRegisterError('등록 중 오류가 발생했습니다.');
        handleFirestoreError(error, 'create', 'lostItems');
      }
    });

    // 보관 기한 계산기
    const today = new Date();
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(today.getDate() - 5);
    const toIso = (d) =>
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

    document.getElementById('calc-found-date').value = toIso(fiveDaysAgo);
    document.getElementById('calc-base-date').value = toIso(today);

    const calcForm = document.getElementById('calc-form');
    const calcError = document.getElementById('calc-error');
    const calcResult = document.getElementById('calc-result');

    function parseUtc(iso) {
      const [y, m, d] = iso.split('-').map(Number);
      return Date.UTC(y, m - 1, d);
    }

    calcForm.addEventListener('submit', (event) => {
      event.preventDefault();
      calcError.style.display = 'none';
      const foundDate = document.getElementById('calc-found-date').value;
      const baseDate = document.getElementById('calc-base-date').value;
      const retentionDays = Number(document.getElementById('calc-retention-days').value);

      if (!foundDate || !baseDate || !Number.isInteger(retentionDays) || retentionDays < 1) {
        calcResult.style.display = 'none';
        calcError.textContent = '습득일, 기준일, 보관 기한(1 이상의 정수)을 올바르게 입력해 주세요.';
        calcError.style.display = 'block';
        return;
      }

      const elapsedDays = Math.floor((parseUtc(baseDate) - parseUtc(foundDate)) / 86400000);
      if (elapsedDays < 0) {
        calcResult.style.display = 'none';
        calcError.textContent = '기준일은 습득일과 같거나 이후 날짜여야 합니다.';
        calcError.style.display = 'block';
        return;
      }

      const isTransfer = elapsedDays >= retentionDays;
      const remaining = isTransfer ? 0 : retentionDays - elapsedDays;

      calcResult.innerHTML =
        '<div class="result-row">' +
          '<span style="font-size:14px;color:#475569;font-weight:500;">판정 결과</span>' +
          (isTransfer
            ? '<span class="status-transfer" style="font-size:20px;">이관 대상</span>'
            : '<span class="status-stored" style="font-size:20px;">보관 중</span>') +
        '</div>' +
        '<div class="result-grid">' +
          '<div>' +
            '<div style="font-size:12px;color:#64748b;">경과일 (기준일 − 습득일)</div>' +
            '<div class="mono" style="font-size:16px;font-weight:600;margin-top:4px;">' + elapsedDays + '일</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:12px;color:#64748b;">' + (isTransfer ? '기한 대비 상태' : '남은 일수 (보관 기한 − 경과일)') + '</div>' +
            '<div class="mono" style="font-size:16px;font-weight:600;margin-top:4px;color:' + (isTransfer ? 'var(--crimson)' : 'var(--emerald)') + ';">' +
              (isTransfer ? (elapsedDays === retentionDays ? '기한 만료 (0일 남음)' : (elapsedDays - retentionDays) + '일 경과') : remaining + '일') +
            '</div>' +
          '</div>' +
        '</div>';
      calcResult.style.display = 'block';
    });
  </script>
</body>
</html>`;
}
