/* Demo mode (config.demo): an optional author line on top (demo.banner), and WhatsApp hand-offs open a preview of the message
   the store's manager would receive, instead of writing to the store. */
(function (root) {
  "use strict";
  var OM = root.OM;
  var demo = OM.config.demo;
  var dialog = null;

  function isOn() { return Boolean(demo); }

  function esc(v) { return OM.ui ? OM.ui.esc(v) : String(v); }

  function textFrom(url) {
    try { return new URL(url).searchParams.get("text") || ""; } catch (err) { return ""; }
  }

  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "demo-modal";
    dialog.setAttribute("aria-labelledby", "demo-modal-title");
    dialog.innerHTML = '<h2 id="demo-modal-title">Так заявка придёт менеджеру</h2>' +
      "<p>Это демо-версия сайта, поэтому сообщение не отправляется. В рабочей версии откроется WhatsApp магазина с этим текстом, и покупателю останется нажать «Отправить».</p>" +
      '<pre class="demo-modal__text" data-demo-text></pre>' +
      '<div class="demo-modal__actions"><button class="btn" type="button" data-demo-close>Понятно</button>' +
      '<a class="link label" href="' + esc(demo.contactUrl) + '" target="_blank" rel="noopener">Обсудить сайт с автором</a></div>';
    document.body.appendChild(dialog);
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target.closest("[data-demo-close]")) dialog.close();
    });
  }

  function showMessage(url) {
    if (!dialog) build();
    var text = textFrom(url);
    var box = dialog.querySelector("[data-demo-text]");
    box.textContent = text;
    box.hidden = !text;
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
  }

  function banner() {
    var bar = document.querySelector(".announce");
    if (!bar) return;
    bar.classList.add("announce--demo");
    bar.innerHTML = "Концепт сайта для One Million · демо, заказы не отправляются · автор " + esc(demo.author) +
      ', <a href="' + esc(demo.contactUrl) + '" target="_blank" rel="noopener">' + esc(demo.contactLabel) + "</a>";
  }

  if (isOn()) {
    document.addEventListener("click", function (e) {
      var link = e.target.closest('a[href*="wa.me/"]');
      if (!link) return;
      e.preventDefault();
      showMessage(link.href);
    }, true);
    if (demo.banner) {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banner);
      else banner();
    }
  }

  OM.demo = { isOn: isOn, showMessage: showMessage };
})(this);
