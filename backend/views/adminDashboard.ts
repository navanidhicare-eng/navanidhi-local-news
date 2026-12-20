export const adminDashboardHtml = `<!doctype html>
<html lang="te">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>నవనిధి లోకల్ న్యూస్ • Admin Dashboard</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0b1220; color: #f8fafc; }
    .hidden { display: none !important; }
    .login-wrap { max-width: 420px; margin: 70px auto; padding: 20px; }
    .shell { display: flex; min-height: 100vh; }
    .sidebar { width: 250px; background: #080d17; border-right: 1px solid #1e293b; padding: 18px 14px; display: flex; flex-direction: column; gap: 6px; }
    .brand { font-size: 18px; font-weight: 800; color: #facc15; padding: 6px 10px 14px; border-bottom: 1px solid #1e293b; margin-bottom: 8px; }
    .brand span { display: block; font-size: 11px; color: #94a3b8; font-weight: 500; margin-top: 2px; }
    .nav-btn { width: 100%; text-align: left; padding: 10px 12px; border: none; border-radius: 8px; background: transparent; color: #cbd5e1; font-size: 14px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 10px; }
    .nav-btn:hover { background: #162032; color: #fff; }
    .nav-btn.active { background: #dc2626; color: #fff; }
    .sidebar-footer { margin-top: auto; padding-top: 12px; border-top: 1px solid #1e293b; }
    .main { flex: 1; padding: 24px; max-width: 1100px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; margin-bottom: 20px; }
    .stat-card { background: #162032; border: 1px solid #24324a; border-radius: 12px; padding: 16px; }
    .stat-label { font-size: 12px; color: #94a3b8; margin-bottom: 6px; }
    .stat-val { font-size: 26px; font-weight: 800; color: #facc15; }
    .card { background: #162032; border: 1px solid #24324a; border-radius: 12px; padding: 18px; margin-bottom: 18px; }
    h1, h2 { margin: 0 0 12px; font-size: 18px; color: #facc15; }
    label { display: block; font-size: 13px; color: #cbd5e1; margin: 10px 0 4px; }
    input, select { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #fff; font-size: 14px; }
    button.primary { margin-top: 14px; padding: 11px 18px; border: none; border-radius: 8px; background: #dc2626; color: #fff; font-weight: 700; cursor: pointer; }
    button.danger { padding: 6px 12px; border: none; border-radius: 6px; background: #ef4444; color: #fff; cursor: pointer; }
    button.toggle { padding: 6px 12px; border: none; border-radius: 6px; background: #0284c7; color: #fff; cursor: pointer; margin-right: 6px; }
    .item { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #24324a; gap: 12px; }
    .item img { width: 76px; height: 48px; object-fit: cover; border-radius: 6px; background: #0f172a; }
    .err { color: #f87171; font-size: 13px; margin-top: 8px; }
    .ok { color: #4ade80; font-size: 13px; margin-top: 8px; }
    @media (max-width: 768px) {
      .shell { flex-direction: column; }
      .sidebar { width: 100%; flex-direction: row; flex-wrap: wrap; border-right: none; border-bottom: 1px solid #1e293b; }
      .brand { width: 100%; }
      .nav-btn { width: auto; }
      .sidebar-footer { margin-top: 0; border-top: none; padding-top: 0; }
    }
  </style>
</head>
<body>
  <div id="loginView" class="login-wrap">
    <div class="card">
      <h1>నవనిధి లోకల్ న్యూస్ • Admin Login</h1>
      <p style="font-size:13px;color:#94a3b8;margin-top:0;">కేవలం Admin అకౌంట్ మాత్రమే వెబ్‌లో లాగిన్ అవ్వగలదు.</p>
      <label>Admin Email</label>
      <input id="email" type="email" placeholder="psdgandepalli@gmail.com" />
      <label>Password</label>
      <input id="password" type="password" placeholder="Password" />
      <button class="primary" style="width:100%;" onclick="login()">Login as Admin</button>
      <div id="loginMsg" class="err"></div>
    </div>
  </div>

  <div id="dashView" class="shell hidden">
    <aside class="sidebar">
      <div class="brand">
        నవనిధి లోకల్ న్యూస్
        <span>Admin Web Panel</span>
      </div>
      <button id="nav-dashboard" class="nav-btn active" onclick="switchTab('dashboard')">📊 Dashboard</button>
      <button id="nav-reporters" class="nav-btn" onclick="switchTab('reporters')">👥 Reporters Approval</button>
      <button id="nav-ads" class="nav-btn" onclick="switchTab('ads')">📢 Manage Ads</button>
      <button id="nav-locations" class="nav-btn" onclick="switchTab('locations')">📍 Districts &amp; Mandals</button>
      <button id="nav-news" class="nav-btn" onclick="switchTab('news')">📰 News Feed (15 Days)</button>
      <div class="sidebar-footer">
        <button class="nav-btn" style="color:#f87171;" onclick="logout()">🚪 Logout</button>
      </div>
    </aside>

    <main class="main">
      <!-- Tab 0: Dashboard -->
      <section id="tab-dashboard">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Total Reporters</div><div id="st-reporters" class="stat-val">0</div></div>
          <div class="stat-card"><div class="stat-label">Active Subscriptions</div><div id="st-subs" class="stat-val">0</div></div>
          <div class="stat-card"><div class="stat-label">Active News (15 Days)</div><div id="st-news" class="stat-val">0</div></div>
          <div class="stat-card"><div class="stat-label">Active Ads</div><div id="st-ads" class="stat-val">0</div></div>
          <div class="stat-card"><div class="stat-label">Districts / Mandals</div><div id="st-locs" class="stat-val">0 / 0</div></div>
        </div>
        <div class="card">
          <h2>Subscription Plan Prices (₹)</h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div><label>Reporter Monthly (₹)</label><input id="planMonthlyInput" type="number" min="1" value="99" /></div>
            <div><label>Reporter Yearly (₹)</label><input id="planYearlyInput" type="number" min="1" value="999" /></div>
            <div><label>Poster Maker Monthly (₹)</label><input id="posterMonthlyInput" type="number" min="1" value="99" /></div>
            <div><label>Poster Maker Yearly (₹)</label><input id="posterYearlyInput" type="number" min="1" value="999" /></div>
          </div>
          <button class="primary" onclick="savePlanPrices()">Save Plan Prices</button>
          <div id="planMsg"></div>
        </div>
        <div class="card">
          <h2>Recent Reporters</h2>
          <div id="reportersList"></div>
        </div>
      </section>

      <!-- Tab 0.5: Reporters Approval -->
      <section id="tab-reporters" class="hidden">
        <div class="card">
          <h2>Reporter KYC &amp; Payment Approvals</h2>
          <div id="approvalList"></div>
        </div>
      </section>

      <!-- Tab 1: Manage Ads -->
      <section id="tab-ads" class="hidden">
        <div class="card">
          <h2>Add Advertisement (యాడ్ జోడించండి)</h2>
          <label>Banner Image (ఫైల్ అప్‌లోడ్)</label>
          <input id="adFile" type="file" accept="image/*" />
          <label>OR Banner Image Link (ఇమేజ్ URL - Optional)</label>
          <input id="adImageUrl" type="url" placeholder="https://example.com/banner.jpg" />
          <label>Title / Business Name (Optional)</label>
          <input id="adTitle" type="text" placeholder="Business name" />
          <label>Click Action Link (Optional - WhatsApp / tel: / https://)</label>
          <input id="adUrl" type="url" placeholder="https://wa.me/919876543210" />
          <label>Target Mandal</label>
          <select id="adMandal"></select>
          <label>Ad Type (యాడ్ రకం)</label>
          <select id="adType" onchange="onAdTypeChange()">
            <option value="standard">Standard Ad (సింగిల్ బ్యానర్)</option>
            <option value="slider">Slider Ad (4 ఇమేజ్‌ల వరకు)</option>
            <option value="fullpage">Full-Page Vertical Ad (నిలువు యాడ్)</option>
            <option value="detail">News Detail Ad (వార్త పేజీ స్క్రోల్ యాడ్ - 4 ఇమేజ్‌ల వరకు)</option>
          </select>
          <div id="afterNewsWrap">
            <label>Show After How Many News Posts (ఎన్ని వార్తల తర్వాత రావాలి?)</label>
            <input id="adAfterNews" type="number" min="1" value="4" />
          </div>
          <div id="sliderExtraWrap" class="hidden" style="margin-top:8px;padding:10px;border:1px dashed #334155;border-radius:8px;">
            <strong style="font-size:13px;color:#facc15;">Extra Slider Images (Image 2, 3, 4 - Optional)</strong>
            <label>Image 2 (File or URL)</label>
            <input id="adFile2" type="file" accept="image/*" />
            <input id="adUrl2" type="url" placeholder="https://example.com/img2.jpg" style="margin-top:6px;" />
            <label>Image 3 (File or URL)</label>
            <input id="adFile3" type="file" accept="image/*" />
            <input id="adUrl3" type="url" placeholder="https://example.com/img3.jpg" style="margin-top:6px;" />
            <label>Image 4 (File or URL)</label>
            <input id="adFile4" type="file" accept="image/*" />
            <input id="adUrl4" type="url" placeholder="https://example.com/img4.jpg" style="margin-top:6px;" />
          </div>
          <label><input id="adActive" type="checkbox" checked style="width:auto;margin-right:6px;" /> Active</label>
          <button class="primary" onclick="createAd()">Publish Ad</button>
          <div id="adMsg"></div>
        </div>
        <div class="card">
          <h2>Existing Advertisements</h2>
          <div id="adList"></div>
        </div>
      </section>

      <!-- Tab 2: Manage Districts & Mandals -->
      <section id="tab-locations" class="hidden">
        <div class="card">
          <h2>Manage Districts &amp; Mandals</h2>
          <label>Select District (జిల్లా ఎంచుకోండి)</label>
          <select id="distSelect" onchange="onDistrictSelectChange()"></select>
          <div id="newDistWrap" class="hidden">
            <label>New District Name (కొత్త జిల్లా)</label>
            <input id="newDistInput" type="text" placeholder="జిల్లా పేరు" />
          </div>
          <label>Mandal Name (మండలం పేరు)</label>
          <input id="mandalInput" type="text" placeholder="మండలం పేరు" />
          <button class="primary" onclick="addLocation()">Add Mandal</button>
          <div id="locMsg"></div>
        </div>
        <div class="card">
          <h2>Configured Locations</h2>
          <div id="locList"></div>
        </div>
      </section>

      <!-- Tab 3: News Feed -->
      <section id="tab-news" class="hidden">
        <div class="card">
          <h2>Active News Posts (Last 15 Days)</h2>
          <div id="newsList"></div>
        </div>
      </section>
    </main>
  </div>

  <script>
    let token = localStorage.getItem("admin_jwt") || "";

    function showLogin() {
      document.getElementById("loginView").classList.remove("hidden");
      document.getElementById("dashView").classList.add("hidden");
    }

    function switchTab(tab) {
      ["dashboard", "reporters", "ads", "locations", "news"].forEach(t => {
        document.getElementById("tab-" + t).classList.toggle("hidden", t !== tab);
        document.getElementById("nav-" + t).classList.toggle("active", t === tab);
      });
    }

    async function showDash() {
      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashView").classList.remove("hidden");
      await Promise.all([loadStats(), loadReporters(), loadLocations(), loadAds(), loadNews()]);
    }

    async function api(path, opts = {}) {
      const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
      if (token) headers.Authorization = "Bearer " + token;
      const res = await fetch(path, { ...opts, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    }

    async function loadPlanPrices() {
      try {
        const p = await api("/settings/plans");
        document.getElementById("planMonthlyInput").value = p.monthlyPrice || 99;
        document.getElementById("planYearlyInput").value = p.yearlyPrice || 999;
        document.getElementById("posterMonthlyInput").value = p.posterMonthlyPrice || 99;
        document.getElementById("posterYearlyInput").value = p.posterYearlyPrice || 999;
      } catch (_) {}
    }

    async function savePlanPrices() {
      const msg = document.getElementById("planMsg");
      msg.textContent = "";
      try {
        const monthlyPrice = Number(document.getElementById("planMonthlyInput").value) || 99;
        const yearlyPrice = Number(document.getElementById("planYearlyInput").value) || 999;
        const posterMonthlyPrice = Number(document.getElementById("posterMonthlyInput").value) || 99;
        const posterYearlyPrice = Number(document.getElementById("posterYearlyInput").value) || 999;
        await api("/admin/settings/plans", {
          method: "PUT",
          body: JSON.stringify({ monthlyPrice, yearlyPrice, posterMonthlyPrice, posterYearlyPrice })
        });
        msg.className = "ok";
        msg.textContent = "Saved! Reporter: ₹" + monthlyPrice + "/₹" + yearlyPrice + " | Poster Maker: ₹" + posterMonthlyPrice + "/₹" + posterYearlyPrice;
      } catch (e) {
        msg.className = "err";
        msg.textContent = e.message;
      }
    }

    async function loadReporters() {
      const data = await api("/admin/reporters");
      const list = data.reporters || [];
      window._reportersMap = {};
      document.getElementById("approvalList").innerHTML = list.length === 0
        ? "<p style='color:#94a3b8'>No reporters found.</p>"
        : list.map(r => {
          window._reportersMap[r.uid] = r;
          const badgeColor = r.approvalStatus === "approved" ? "#4ade80" : (r.approvalStatus === "rejected" ? "#f87171" : "#facc15");
          const consentStr = r.termsAcceptedAt ? new Date(r.termsAcceptedAt).toLocaleString() : (r.createdAt ? new Date(r.createdAt).toLocaleString() : "Recorded at registration");
          const typeLabel = r.accountType === "poster_maker"
            ? "POSTER MAKER (" + (r.customBrandName || "Custom Brand") + ")"
            : "PUBLIC REPORTER";
          return '<div class="card" style="background:#0b1220;margin-bottom:12px;">'
            + '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">'
            + '<div><strong>' + r.name + '</strong> (' + r.email + ') <span style="font-size:11px;padding:2px 8px;border-radius:10px;background:#1e293b;color:#38bdf8;">' + typeLabel + '</span><br>'
            + '<small style="color:#94a3b8">' + r.mandal + ' • ' + r.district + ' • 📞 ' + (r.phone || '') + ' • Plan: ' + (r.paymentPlan || 'monthly').toUpperCase() + '</small><br>'
            + '<small style="color:#cbd5e1">Terms & Privacy (' + (r.termsVersion || 'v1.0') + ') Accepted: ' + consentStr + '</small></div>'
            + '<span style="font-weight:bold;color:' + badgeColor + '">' + (r.approvalStatus || 'pending').toUpperCase() + '</span></div>'
            + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">'
            + (r.photoUrl ? '<div><small>Live Photo (<a href="' + r.photoUrl + '" target="_blank" style="color:#38bdf8;">Open</a>)</small><br><img src="' + r.photoUrl + '" style="width:90px;height:90px;object-fit:cover;border-radius:8px;"/></div>' : '')
            + (r.aadharFrontUrl ? '<div><small>Aadhaar Front (<a href="' + r.aadharFrontUrl + '" target="_blank" style="color:#38bdf8;">Open</a>)</small><br><img src="' + r.aadharFrontUrl + '" style="width:130px;height:90px;object-fit:cover;border-radius:8px;"/></div>' : '')
            + (r.aadharBackUrl ? '<div><small>Aadhaar Back (<a href="' + r.aadharBackUrl + '" target="_blank" style="color:#38bdf8;">Open</a>)</small><br><img src="' + r.aadharBackUrl + '" style="width:130px;height:90px;object-fit:cover;border-radius:8px;"/></div>' : '')
            + (r.paymentProofUrl ? '<div><small>Payment Proof (<a href="' + r.paymentProofUrl + '" target="_blank" style="color:#38bdf8;">Open</a>)</small><br><img src="' + r.paymentProofUrl + '" style="width:130px;height:90px;object-fit:cover;border-radius:8px;"/></div>' : '')
            + '</div>'
            + '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">'
            + '<button class="toggle" style="background:#16a34a;" onclick="setApproval(\\'' + r.uid + '\\', \\'approved\\')">✓ Approve</button>'
            + '<button class="danger" onclick="setApproval(\\'' + r.uid + '\\', \\'rejected\\')">✕ Reject</button>'
            + '<button class="toggle" style="background:#0284c7;" onclick="printReporterDossier(\\'' + r.uid + '\\')">📄 Print / Download KYC & Terms Proof (PDF)</button>'
            + '</div></div>';
        }).join("");
    }

    function printReporterDossier(uid) {
      const r = (window._reportersMap || {})[uid];
      if (!r) return;
      const w = window.open("", "_blank");
      if (!w) { alert("Please allow popups to download/print the proof PDF."); return; }
      const consentTime = r.termsAcceptedAt ? new Date(r.termsAcceptedAt).toLocaleString() : (r.createdAt ? new Date(r.createdAt).toLocaleString() : "Recorded");
      const esc = (s) => String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>KYC & Consent Proof - ' + esc(r.name) + '</title>'
        + '<style>body{font-family:sans-serif;padding:24px;color:#111;max-width:820px;margin:auto}h1{color:#b91c1c;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}.box{border:1px solid #cbd5e1;padding:10px;border-radius:6px}.box img{max-width:100%;max-height:240px;object-fit:contain;margin-top:6px}.legal{background:#f8fafc;border:1px solid #94a3b8;padding:12px;border-radius:6px;margin-top:16px;font-size:12.5px;line-height:1.5}@media print{.noprint{display:none}}</style></head><body>'
        + '<div class="noprint" style="margin-bottom:16px;"><button onclick="window.print()" style="padding:10px 18px;background:#b91c1c;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;">Save as PDF / Print</button></div>'
        + '<h1>నవనిధి లోకల్ న్యూస్ — Official Reporter Verification & Consent Proof</h1>'
        + '<p style="color:#475569;font-size:13px;">Generated on: ' + new Date().toLocaleString() + '</p>'
        + '<table>'
        + '<tr><th>Reporter UID</th><td>' + esc(r.uid) + '</td><th>Approval Status</th><td>' + esc((r.approvalStatus || "pending").toUpperCase()) + '</td></tr>'
        + '<tr><th>Full Name</th><td>' + esc(r.name) + '</td><th>Account Type</th><td>' + esc(r.accountType === "poster_maker" ? "Poster Maker (" + (r.customBrandName || "") + ")" : "Public Reporter") + '</td></tr>'
        + '<tr><th>Phone</th><td>' + esc(r.phone) + '</td><th>Email</th><td>' + esc(r.email) + '</td></tr>'
        + '<tr><th>District / Mandal</th><td>' + esc(r.district) + ' / ' + esc(r.mandal) + '</td><th>Registered At</th><td>' + esc(r.createdAt ? new Date(r.createdAt).toLocaleString() : "-") + '</td></tr>'
        + '</table>'
        + '<div class="legal"><strong>Digital Consent & Legal Liability Record:</strong><br>'
        + 'The reporter explicitly accepted the <strong>Terms & Conditions (' + esc(r.termsVersion || "v1.0") + ')</strong> and <strong>Privacy Policy</strong> at <strong>' + esc(consentTime) + '</strong>.<br>'
        + 'Under IT Act 2000 Sec. 79 (Intermediary Safe Harbor) and the accepted Reporter Agreement, the reporter bears 100% sole legal, civil, and criminal responsibility for all news, photos, and content published under their account.</div>'
        + '<div class="grid">'
        + (r.photoUrl ? '<div class="box"><strong>Live Photo</strong><br><img src="' + r.photoUrl + '"/></div>' : '')
        + (r.aadharFrontUrl ? '<div class="box"><strong>Aadhaar Front</strong><br><img src="' + r.aadharFrontUrl + '"/></div>' : '')
        + (r.aadharBackUrl ? '<div class="box"><strong>Aadhaar Back</strong><br><img src="' + r.aadharBackUrl + '"/></div>' : '')
        + (r.paymentProofUrl ? '<div class="box"><strong>Payment Proof</strong><br><img src="' + r.paymentProofUrl + '"/></div>' : '')
        + '</div></body></html>');
      w.document.close();
    }

    async function setApproval(uid, status) {
      await api("/admin/reporters/" + uid + "/approval", {
        method: "PATCH",
        body: JSON.stringify({ approvalStatus: status })
      });
      await Promise.all([loadReporters(), loadStats()]);
    }

    async function loadStats() {
      loadPlanPrices();
      const s = await api("/admin/stats");
      document.getElementById("st-reporters").textContent = s.totalReporters;
      document.getElementById("st-subs").textContent = s.activeSubscriptions;
      document.getElementById("st-news").textContent = s.activeNews;
      document.getElementById("st-ads").textContent = s.activeAds;
      document.getElementById("st-locs").textContent = s.totalDistricts + " / " + s.totalMandals;
      const reps = s.recentReporters || [];
      document.getElementById("reportersList").innerHTML = reps.length === 0
        ? "<p style='color:#94a3b8'>No reporters registered yet.</p>"
        : reps.map(r =>
          '<div class="item"><div><strong>' + r.name + '</strong> (' + r.email + ')<br>'
          + '<small style="color:#94a3b8">' + r.mandal + ' • ' + r.district + ' • ' + (r.phone || '') + '</small></div>'
          + '<span style="font-size:12px;color:' + (r.is_subscribed ? '#4ade80' : '#facc15') + '">'
          + (r.is_subscribed ? 'Subscribed' : 'Free') + '</span></div>'
        ).join("");
    }

    async function login() {
      const msg = document.getElementById("loginMsg");
      msg.textContent = "";
      try {
        const data = await api("/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
          })
        });
        if (data.user.role !== "admin") {
          msg.textContent = "ఈ అకౌంట్‌కు Admin అనుమతి లేదు.";
          return;
        }
        token = data.token;
        localStorage.setItem("admin_jwt", token);
        await showDash();
      } catch (e) {
        msg.textContent = e.message;
      }
    }

    function logout() {
      token = "";
      localStorage.removeItem("admin_jwt");
      showLogin();
    }

    function onDistrictSelectChange() {
      const sel = document.getElementById("distSelect").value;
      document.getElementById("newDistWrap").classList.toggle("hidden", sel !== "__NEW__");
    }

    async function loadLocations() {
      const data = await api("/locations");
      const locs = data.locations || [];
      const districts = [...new Set(locs.map(l => l.district))];
      const mandals = [...new Set(locs.map(l => l.mandal))];

      const distSelect = document.getElementById("distSelect");
      distSelect.innerHTML = districts.map(d => '<option value="' + d + '">' + d + '</option>').join("")
        + '<option value="__NEW__">+ Add New District</option>';
      onDistrictSelectChange();

      const adMandal = document.getElementById("adMandal");
      adMandal.innerHTML = '<option value="All">All Mandals</option>' + mandals.map(m => '<option value="' + m + '">' + m + '</option>').join("");

      document.getElementById("locList").innerHTML = locs.length === 0
        ? "<p style='color:#94a3b8'>No locations configured.</p>"
        : locs.map(l =>
          '<div class="item"><div><strong>' + l.mandal + '</strong> <small style="color:#94a3b8">(' + l.district + ')</small></div>'
          + '<button class="danger" onclick="delLocation(\\'' + l.id + '\\')">Delete</button></div>'
        ).join("");
    }

    async function addLocation() {
      const msg = document.getElementById("locMsg");
      msg.textContent = "";
      const sel = document.getElementById("distSelect").value;
      const district = sel === "__NEW__" ? document.getElementById("newDistInput").value.trim() : sel;
      const mandal = document.getElementById("mandalInput").value.trim();
      if (!district || !mandal) {
        msg.className = "err";
        msg.textContent = "District and mandal are required";
        return;
      }
      try {
        await api("/admin/locations", {
          method: "POST",
          body: JSON.stringify({ district, mandal })
        });
        document.getElementById("mandalInput").value = "";
        document.getElementById("newDistInput").value = "";
        msg.className = "ok";
        msg.textContent = "Added: " + mandal + " (" + district + ")";
        await Promise.all([loadLocations(), loadStats()]);
      } catch (e) {
        msg.className = "err";
        msg.textContent = e.message;
      }
    }

    async function delLocation(id) {
      await api("/admin/locations/" + id, { method: "DELETE" });
      await Promise.all([loadLocations(), loadStats()]);
    }

    function fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }

    async function loadAds() {
      const data = await api("/admin/ads");
      const ads = data.ads || [];
      document.getElementById("adList").innerHTML = ads.length === 0
        ? "<p style='color:#94a3b8'>No ads yet.</p>"
        : ads.map(a =>
          '<div class="item"><div style="display:flex;gap:12px;align-items:center;">'
          + '<img src="' + a.imageUrl + '" />'
          + '<div><strong>' + (a.title || "Untitled Ad") + '</strong> (' + (a.isActive ? "Active" : "Off") + ')<br>'
          + '<small style="color:#94a3b8">Type: ' + (a.adType === "fullpage" ? "Full-Page" : (a.adType === "detail" ? "News Detail (" + (1 + (a.extraImages ? a.extraImages.length : 0)) + " imgs) • Every News Page" : (a.adType === "slider" ? "Slider (" + (1 + (a.extraImages ? a.extraImages.length : 0)) + " imgs) • After " + (a.showAfterNews || 4) + " news" : "Standard • After " + (a.showAfterNews || 4) + " news"))) + ' • Mandal: ' + a.targetMandal + '</small></div></div>'
          + '<div><button class="toggle" onclick="toggleAd(\\'' + a.adId + '\\',' + (!a.isActive) + ')">' + (a.isActive ? "Turn Off" : "Turn On") + '</button>'
          + '<button class="danger" onclick="delAd(\\'' + a.adId + '\\')">Delete</button></div></div>'
        ).join("");
    }

    function onAdTypeChange() {
      const t = document.getElementById("adType").value;
      const showMulti = t === "slider" || t === "detail";
      document.getElementById("sliderExtraWrap").classList.toggle("hidden", !showMulti);
      document.getElementById("afterNewsWrap").classList.toggle("hidden", t === "detail");
    }

    async function uploadAdImage(file) {
      try {
        const contentType = file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
        const presign = await api("/media/presign", {
          method: "POST",
          body: JSON.stringify({ scope: "ad", contentType })
        });
        const putRes = await fetch(presign.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: file
        });
        if (putRes.ok && presign.publicUrl) {
          return presign.publicUrl;
        }
      } catch (_) {}
      return await fileToBase64(file);
    }

    async function readOptionalImage(fileId, urlId) {
      const f = document.getElementById(fileId).files[0];
      if (f) return await uploadAdImage(f);
      return document.getElementById(urlId).value.trim();
    }

    async function createAd() {
      const msg = document.getElementById("adMsg");
      msg.textContent = "";
      const file = document.getElementById("adFile").files[0];
      const pastedImageUrl = document.getElementById("adImageUrl").value.trim();
      if (!file && !pastedImageUrl) {
        msg.className = "err";
        msg.textContent = "Please choose a banner image or paste an image URL";
        return;
      }
      try {
        const imageUrl = file ? await uploadAdImage(file) : pastedImageUrl;
        const adType = document.getElementById("adType").value;
        const extraImages = [];
        if (adType === "slider" || adType === "detail") {
          for (const [fId, uId] of [["adFile2", "adUrl2"], ["adFile3", "adUrl3"], ["adFile4", "adUrl4"]]) {
            const val = await readOptionalImage(fId, uId);
            if (val) extraImages.push(val);
          }
        }
        await api("/admin/ads", {
          method: "POST",
          body: JSON.stringify({
            imageUrl,
            title: document.getElementById("adTitle").value,
            clickUrl: document.getElementById("adUrl").value,
            targetMandal: document.getElementById("adMandal").value,
            adType,
            showAfterNews: Number(document.getElementById("adAfterNews").value) || 4,
            extraImages,
            isActive: document.getElementById("adActive").checked
          })
        });
        ["adTitle", "adUrl", "adImageUrl", "adFile", "adFile2", "adUrl2", "adFile3", "adUrl3", "adFile4", "adUrl4"].forEach(id => {
          document.getElementById(id).value = "";
        });
        msg.className = "ok";
        msg.textContent = "Ad published!";
        await Promise.all([loadAds(), loadStats()]);
      } catch (e) {
        msg.className = "err";
        msg.textContent = e.message;
      }
    }

    async function toggleAd(id, nextState) {
      await api("/admin/ads/" + id, { method: "PATCH", body: JSON.stringify({ isActive: nextState }) });
      await Promise.all([loadAds(), loadStats()]);
    }

    async function delAd(id) {
      await api("/admin/ads/" + id, { method: "DELETE" });
      await Promise.all([loadAds(), loadStats()]);
    }

    async function loadNews() {
      const data = await api("/news?limit=50");
      const posts = data.posts || [];
      document.getElementById("newsList").innerHTML = posts.length === 0
        ? "<p style='color:#94a3b8'>No active news posts.</p>"
        : posts.map(p =>
          '<div class="item"><div style="display:flex;gap:12px;align-items:center;">'
          + (p.imageUrl ? '<img src="' + p.imageUrl + '" />' : '')
          + '<div><strong>' + p.headline + '</strong><br>'
          + '<small style="color:#94a3b8">' + p.mandal + ' • ' + p.district + ' • By ' + p.reporterName + ' • 👁 ' + (p.viewsCount || 0) + ' views</small></div></div>'
          + '<button class="danger" onclick="delNews(\\'' + p.postId + '\\')">Delete</button></div>'
        ).join("");
    }

    async function delNews(id) {
      await api("/admin/news/" + id, { method: "DELETE" });
      await Promise.all([loadNews(), loadStats()]);
    }

    (async () => {
      if (!token) return showLogin();
      try {
        const me = await api("/auth/me");
        if (me.user.role !== "admin") throw new Error("Not admin");
        await showDash();
      } catch {
        logout();
      }
    })();
  </script>
</body>
</html>`;
