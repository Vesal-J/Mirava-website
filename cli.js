/* Mirava CLI section: download card + command generator.
   Self-contained i18n (data-cli-i18n) so it never collides with script.js. */
(function () {
  "use strict";

  /* ------------------------------------------------------------ i18n */
  var T = {
    fa: {
      cliEyebrow: "نسخه پکیج‌ها",
      cliTitle: "نسخه پکیج‌ها را در میرورها بررسی کنید",
      cliSub:
        "ببینید هر میرور چه نسخه‌ای از پکیج‌ها را ارائه می‌دهد — برای apt، npm، PyPI، Docker و بیشتر.",
      downloadTitle: "نصب ابزار خط فرمان میراوا",
      downloadSub: "آخرین نسخه از GitHub Releases — همراه checksums.txt برای تأیید.",
      tabLinux: "لینوکس",
      tabMacos: "macOS",
      tabWindows: "ویندوز",
      allReleases: "همه نسخه‌ها در GitHub ↗",
      verifyNote:
        "قبل از نصب، فایل را با checksums.txt (SHA-256) تأیید کنید. در macOS اگر Gatekeeper فایل را مسدود کرد، آن را از تنظیمات Privacy & Security مجاز کنید یا فلگ قرنطینه را پاک کنید:",
      genEyebrow: "دستور آماده",
      genTitle: "دستور بررسی را کپی کنید",
      genSub:
        "میرور و پکیج را انتخاب کنید تا دستور بررسی نسخه ساخته شود.",
      mirrorUrl: "آدرس میرور",
      copyHint: "برای کپی کلیک کنید",
      checkType: "نوع بررسی",
      typeVersion: "نسخه پکیج",
      typeStatus: "وضعیت",
      typeSpeed: "سرعت",
      namePackage: "پکیج",
      nameModule: "ماژول",
      nameImage: "ایمج",
      nameCrate: "کرِیت",
      versionPin: "نسخه (اختیاری)",
      aptRelease: "سوئیت",
      aptComponent: "کامپوننت",
      aptArch: "معماری",
      timeoutLabel: "مدت آزمون (ثانیه)",
      tryOnNetwork: "می‌خواهید امتحان کنید؟",
      tryNote:
        "این دستور را روی شبکه خودتان اجرا کنید تا نتیجه واقعی همان‌جایی که هستید را ببینید.",
      copied: "کپی شد.",
      groupOs: "میرورهای سیستم‌عامل",
      groupLang: "رجیستری‌های زبان",
      groupContainer: "رجیستری کانتینر",
    },
    en: {
      cliEyebrow: "Package versions",
      cliTitle: "Check package versions across mirrors",
      cliSub:
        "See which version each mirror serves — for apt, npm, PyPI, Docker and more.",
      downloadTitle: "Install the Mirava CLI",
      downloadSub:
        "Latest build from GitHub Releases — checksums.txt included for verification.",
      tabLinux: "Linux",
      tabMacos: "macOS",
      tabWindows: "Windows",
      allReleases: "All releases on GitHub ↗",
      verifyNote:
        "Verify the archive against checksums.txt (SHA-256) before installing. On macOS, Gatekeeper may block the unsigned binary — allow it under Privacy & Security, or clear the quarantine flag:",
      genEyebrow: "Ready-made command",
      genTitle: "Copy the check command",
      genSub:
        "Pick a mirror and a package and the version-check command is built for you.",
      mirrorUrl: "Mirror URL",
      copyHint: "Click to copy",
      checkType: "Check type",
      typeVersion: "Package version",
      typeStatus: "Status",
      typeSpeed: "Speed",
      namePackage: "Package",
      nameModule: "Module",
      nameImage: "Image",
      nameCrate: "Crate",
      versionPin: "Version (optional)",
      aptRelease: "Suite",
      aptComponent: "Component",
      aptArch: "Architecture",
      timeoutLabel: "Test duration (seconds)",
      tryOnNetwork: "Want to try it?",
      tryNote:
        "Run this command on your own network to see the result exactly where you are.",
      copied: "Copied.",
      groupOs: "OS mirrors",
      groupLang: "Language registries",
      groupContainer: "Container registries",
    },
  };

  function currentLang() {
    try {
      return localStorage.getItem("mirava-lang") || "fa";
    } catch (e) {
      return "fa";
    }
  }
  function t(key) {
    var lang = currentLang();
    return (T[lang] && T[lang][key]) || T.en[key] || key;
  }

  function applyLang() {
    document.querySelectorAll("[data-cli-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-cli-i18n"));
    });
    document.querySelectorAll("[data-cli-i18n-title]").forEach(function (el) {
      el.title = t(el.getAttribute("data-cli-i18n-title"));
    });
    document.querySelectorAll("[data-cli-i18n-ph]").forEach(function (el) {
      el.placeholder = t(el.getAttribute("data-cli-i18n-ph"));
    });
    // Group labels are rendered dynamically
    document.querySelectorAll("[data-cli-group]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-cli-group"));
    });
    syncFields();
  }

  /* -------------------------------------------------------------- meta */
  // Mirrors the TechMeta list in mirava-api/internal/ui/ui.go.
  var TECHS = [
    { tech: "ubuntu", label: "Ubuntu", group: "os", apt: true, nameOptional: true, defaultMirror: "http://mirrors.aliyun.com/ubuntu", nameLabel: "Package" },
    { tech: "debian", label: "Debian", group: "os", apt: true, nameOptional: true, defaultMirror: "http://deb.debian.org/debian", nameLabel: "Package" },
    { tech: "pacman", label: "Pacman (Arch)", group: "os", nameOptional: true, defaultMirror: "https://mirrors.edge.kernel.org/archlinux", nameLabel: "Package" },
    { tech: "npm", label: "npm", group: "language", nameRequired: true, nameOptional: true, defaultMirror: "https://registry.npmmirror.com", nameLabel: "Package" },
    { tech: "pypi", label: "PyPI", group: "language", nameRequired: true, nameOptional: true, defaultMirror: "https://pypi.org", nameLabel: "Package" },
    { tech: "cargo", label: "Cargo", group: "language", nameRequired: true, nameOptional: true, defaultMirror: "https://crates.io", nameLabel: "Crate" },
    { tech: "composer", label: "Composer", group: "language", nameRequired: true, nameOptional: true, defaultMirror: "https://packagist.org", nameLabel: "Package" },
    { tech: "go", label: "Go proxy", group: "language", nameRequired: true, nameOptional: true, defaultMirror: "https://goproxy.cn", nameLabel: "Module" },
    { tech: "docker", label: "Docker", group: "container", nameRequired: true, defaultMirror: "https://mirror.gcr.io", nameLabel: "Image" },
  ];
  var GROUPS = [
    { id: "os", key: "groupOs" },
    { id: "language", key: "groupLang" },
    { id: "container", key: "groupContainer" },
  ];

  var APT_RELEASES = ["noble", "jammy", "focal", "bookworm", "bullseye", "trixie"];
  var APT_COMPONENTS = ["main", "universe", "restricted", "multiverse", "contrib", "non-free"];
  var APT_ARCHES = ["amd64", "arm64", "armhf", "i386"];

  /* -------------------------------------------------- install commands */
  // From mirava-cli/readme.md — one snippet per OS tab.
  var INSTALL = {
    linux:
      "# amd64 (most Linux distros)\n" +
      "curl -LO https://github.com/MiravaOrg/mirava-cli/releases/latest/download/mirava-linux-amd64.tar.gz\n" +
      "tar -xzf mirava-linux-amd64.tar.gz\n" +
      "sudo mv mirava /usr/local/bin/\n\n" +
      "# arm64 (e.g. Raspberry Pi, ARM servers)\n" +
      "curl -LO https://github.com/MiravaOrg/mirava-cli/releases/latest/download/mirava-linux-arm64.tar.gz\n" +
      "tar -xzf mirava-linux-arm64.tar.gz\n" +
      "sudo mv mirava /usr/local/bin/",
    macos:
      "# Apple Silicon (M1/M2/M3/M4)\n" +
      "curl -LO https://github.com/MiravaOrg/mirava-cli/releases/latest/download/mirava-darwin-arm64.tar.gz\n" +
      "tar -xzf mirava-darwin-arm64.tar.gz\n" +
      "sudo mv mirava /usr/local/bin/\n\n" +
      "# Intel Mac\n" +
      "curl -LO https://github.com/MiravaOrg/mirava-cli/releases/latest/download/mirava-darwin-amd64.tar.gz\n" +
      "tar -xzf mirava-darwin-amd64.tar.gz\n" +
      "sudo mv mirava /usr/local/bin/",
    windows:
      "# In PowerShell, from your Downloads folder\n" +
      "Expand-Archive mirava-windows-amd64.zip -DestinationPath .\n" +
      "New-Item -ItemType Directory -Force \"$env:LOCALAPPDATA\\Programs\\mirava\" | Out-Null\n" +
      "Move-Item mirava.exe \"$env:LOCALAPPDATA\\Programs\\mirava\\\"\n\n" +
      "# Add to PATH (persistent, current user)\n" +
      '[Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";$env:LOCALAPPDATA\\Programs\\mirava", "User")',
  };

  /* -------------------------------------------------------------- dom */
  function $(id) { return document.getElementById(id); }
  var root = $("cli-section");
  if (!root) return;

  var mirrorInput = $("cli-mirror-input");
  var nameInput = $("cli-name-input");
  var versionInput = $("cli-version-input");
  var nameLabel = $("cli-name-label");
  var releaseSelect = $("cli-release-select");
  var componentSelect = $("cli-component-select");
  var archSelect = $("cli-arch-select");
  var timeoutInput = $("cli-timeout-input");
  var cliCommand = $("cli-command");
  var copyToast = $("cliCopyToast");

  var state = { tech: "npm", type: "version", os: "linux" };

  /* ------------------------------------------------------------ utils */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast() {
    if (!copyToast) return;
    copyToast.classList.add("show");
    setTimeout(function () { copyToast.classList.remove("show"); }, 1800);
  }

  function copyText(text) {
    var done = function () { showToast(); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text); done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* noop */ }
    document.body.removeChild(ta);
  }

  function meta() {
    for (var i = 0; i < TECHS.length; i++) {
      if (TECHS[i].tech === state.tech) return TECHS[i];
    }
    return {};
  }

  /* ------------------------------------------------- command generator */
  function buildCommand() {
    var m = meta();
    var mirror = mirrorInput.value.trim() || m.defaultMirror || "<mirror-url>";
    var parts = ["mirava", state.tech];

    if (state.type === "version") {
      parts.push("package", mirror);
      var name = nameInput.value.trim();
      if (name) parts.push(name);
      if (m.apt) {
        if (releaseSelect.value) parts.push("-r", releaseSelect.value);
        if (componentSelect.value) parts.push("-c", componentSelect.value);
        if (archSelect.value) parts.push("-a", archSelect.value);
      }
      var ver = versionInput.value.trim();
      if (ver) parts.push("--version", ver);
    } else if (state.type === "speed") {
      parts.push("speed", mirror);
      if (m.nameOptional && nameInput.value.trim() !== "") parts.push("-p", nameInput.value.trim());
      var to = parseInt(timeoutInput.value, 10);
      if (!isNaN(to) && to > 0 && to !== 10) parts.push("-t", String(to));
    } else {
      parts.push("status", mirror);
    }
    return parts.join(" ");
  }

  function updateCommand() {
    cliCommand.textContent = buildCommand();
  }

  function syncFields() {
    var m = meta();
    var isVersion = state.type === "version";
    var isSpeed = state.type === "speed";

    $("cli-fields-apt").hidden = !(m.apt && isVersion);

    var nameRow = $("cli-fields-name");
    var nameNeeded = isVersion ? !!m.nameRequired : isSpeed && !!m.nameOptional;
    nameRow.hidden = !nameNeeded;
    if (nameNeeded) {
      nameLabel.textContent = t(m.nameLabel === "Module" ? "nameModule"
        : m.nameLabel === "Image" ? "nameImage"
        : m.nameLabel === "Crate" ? "nameCrate" : "namePackage");
      nameInput.required = isVersion;
      versionInput.hidden = !isVersion;
      $("cli-version-label").hidden = !isVersion;
    }

    $("cli-fields-speed").hidden = !isSpeed;

    if (m.defaultMirror) mirrorInput.placeholder = m.defaultMirror;

    updateCommand();
  }

  /* ------------------------------------------------------------- boot */
  function renderTechChips() {
    var wrap = $("cli-tech-groups");
    wrap.innerHTML = "";
    GROUPS.forEach(function (g) {
      var groupEl = document.createElement("div");
      groupEl.className = "cli-tech-group";
      var label = document.createElement("span");
      label.className = "cli-group-label";
      label.setAttribute("data-cli-group", g.key);
      groupEl.appendChild(label);
      var chips = document.createElement("div");
      chips.className = "cli-tech-chips";
      TECHS.filter(function (tm) { return tm.group === g.id; }).forEach(function (tm) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "cli-tech-chip" + (tm.tech === state.tech ? " active" : "");
        b.setAttribute("data-tech", tm.tech);
        b.textContent = tm.label;
        b.addEventListener("click", function () {
          state.tech = tm.tech;
          wrap.querySelectorAll(".cli-tech-chip").forEach(function (c) {
            c.classList.toggle("active", c.getAttribute("data-tech") === tm.tech);
          });
          syncFields();
        });
        chips.appendChild(b);
      });
      groupEl.appendChild(chips);
      wrap.appendChild(groupEl);
    });
  }

  function renderAptSelects() {
    function fill(sel, items) {
      sel.innerHTML = "";
      items.forEach(function (item) {
        var o = document.createElement("option");
        o.value = item;
        o.textContent = item;
        sel.appendChild(o);
      });
    }
    fill(releaseSelect, APT_RELEASES);
    fill(componentSelect, APT_COMPONENTS);
    fill(archSelect, APT_ARCHES);
  }

  function renderInstallTabs() {
    var tabs = root.querySelectorAll(".cli-os-tab");
    tabs.forEach(function (tab) {
      tab.classList.toggle("active", tab.getAttribute("data-os") === state.os);
      tab.addEventListener("click", function () {
        state.os = tab.getAttribute("data-os");
        tabs.forEach(function (tb) {
          tb.classList.toggle("active", tb === tab);
        });
        $("cli-install-code").textContent = INSTALL[state.os];
        var xattr = $("cli-xattr-code");
        if (xattr) xattr.hidden = state.os !== "macos";
      });
    });
    $("cli-install-code").textContent = INSTALL[state.os];
  }

  function init() {
    renderTechChips();
    renderAptSelects();
    renderInstallTabs();

    // Check-type chips
    root.querySelectorAll(".cli-type-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.type = chip.getAttribute("data-type");
        root.querySelectorAll(".cli-type-chip").forEach(function (c) {
          c.classList.toggle("active", c === chip);
        });
        syncFields();
      });
    });

    // Live command updates
    ["cli-mirror-input", "cli-name-input", "cli-version-input", "cli-timeout-input"].forEach(function (id) {
      $(id).addEventListener("input", updateCommand);
    });
    [releaseSelect, componentSelect, archSelect].forEach(function (sel) {
      sel.addEventListener("change", updateCommand);
    });

    // Copy buttons
    $("cli-copy-command").addEventListener("click", function () {
      if (cliCommand.textContent) copyText(cliCommand.textContent);
    });
    $("cli-install-code").addEventListener("click", function () {
      copyText(INSTALL[state.os]);
    });
    $("cli-copy-mirror").addEventListener("click", function () {
      var v = mirrorInput.value || mirrorInput.placeholder;
      if (v) copyText(v);
    });

    // Follow the site's existing FA/EN toggle
    var langToggle = document.getElementById("langToggle");
    if (langToggle) {
      langToggle.addEventListener("click", function () {
        setTimeout(applyLang, 0);
      });
    }

    applyLang();
    syncFields();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
