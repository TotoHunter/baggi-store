/* BAGGI on-site custom design studio.
   The customer creates artwork here; the saved PNG is stored by BAGGI and
   handed to Inklar by the BAGGI team. No API key or card payment is needed. */
(function () {
  "use strict";

  var cfg = window.BAGGI_CONFIG;
  if (!cfg) return;

  var formHost = document.querySelector("[data-design-form]");
  var previewHost = document.querySelector("[data-design-preview]");
  if (!formHost || !previewHost) return;

  var provider = cfg.customProvider || {};
  var size = 720;
  var exportSizes = [2000, 1600, 1200];
  var products = (cfg.products || []).filter(function (p) {
    return p.podPending && (p.category === "custom" || p.id === "gods-plan-tee");
  });
  if (!products.length) return;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clean(value, max) {
    return String(value == null ? "" : value).trim().slice(0, max);
  }

  function waUrl(message) {
    return "https://wa.me/" + (cfg.contact && cfg.contact.whatsapp || "") +
      "?text=" + encodeURIComponent(message);
  }

  function sizesFor(product) {
    var sizes = Object.keys((product && product.supplier && product.supplier.sizes) || {});
    return sizes.length ? sizes : ["One size"];
  }

  var params = new URLSearchParams(window.location.search);
  var requested = params.get("product") || products[0].id;
  var product = products.filter(function (p) { return p.id === requested; })[0] || products[0];
  var state = {
    productId: product.id,
    size: sizesFor(product)[0],
    itemColor: product.variant || "BAGGI",
    text: "",
    textColor: "#141517",
    fontSize: 96,
    backgroundMode: "transparent",
    backgroundColor: "#d3f85a",
    imageScale: 1,
    x: 50,
    y: 50,
    rotate: 0
  };

  var uploadImage = null;
  var productImage = new Image();
  productImage.onload = drawPreview;
  productImage.onerror = drawPreview;
  productImage.src = "assets/" + product.image;

  function drawCover(ctx, image, w, h) {
    var ratio = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    var dw = image.naturalWidth * ratio;
    var dh = image.naturalHeight * ratio;
    ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(/\s+/);
    var lines = [];
    var line = "";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawArt(ctx, w, h, includeBackground) {
    ctx.clearRect(0, 0, w, h);
    if (includeBackground && state.backgroundMode === "solid") {
      ctx.fillStyle = state.backgroundColor;
      ctx.fillRect(0, 0, w, h);
    }

    if (uploadImage) {
      var maxW = w * 0.72 * state.imageScale;
      var maxH = h * 0.72 * state.imageScale;
      var ratio = Math.min(maxW / uploadImage.naturalWidth, maxH / uploadImage.naturalHeight);
      var dw = uploadImage.naturalWidth * ratio;
      var dh = uploadImage.naturalHeight * ratio;
      ctx.save();
      ctx.translate(
        w / 2 + ((state.x - 50) / 100) * w * 0.34,
        h / 2 + ((state.y - 50) / 100) * h * 0.34
      );
      ctx.rotate((state.rotate * Math.PI) / 180);
      ctx.drawImage(uploadImage, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }

    var text = state.text.trim();
    if (text) {
      var fontSize = Math.round(state.fontSize * (w / 720));
      ctx.save();
      ctx.font = "800 " + fontSize + "px Arial, Helvetica, sans-serif";
      ctx.fillStyle = state.textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var lines = wrapLines(ctx, text.toUpperCase(), w * 0.84);
      var lineHeight = fontSize * 1.05;
      var startY = h / 2 - ((lines.length - 1) * lineHeight) / 2 +
        ((state.y - 50) / 100) * h * 0.34;
      lines.forEach(function (line, i) {
        ctx.fillText(line, w / 2 + ((state.x - 50) / 100) * w * 0.34, startY + i * lineHeight);
      });
      ctx.restore();
    }
  }

  function drawPreview() {
    var canvas = document.getElementById("studio-preview-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#1a1a1e";
    ctx.fillRect(0, 0, size, size);
    if (productImage.complete && productImage.naturalWidth) {
      drawCover(ctx, productImage, size, size);
    } else {
      ctx.fillStyle = "#2a2b30";
      ctx.fillRect(0, 0, size, size);
    }
    ctx.save();
    ctx.globalAlpha = 0.96;
    drawArt(ctx, size, size, false);
    ctx.restore();
  }

  function artworkDataUrl() {
    var canvas = document.createElement("canvas");
    for (var i = 0; i < exportSizes.length; i++) {
      var px = exportSizes[i];
      canvas.width = px;
      canvas.height = px;
      drawArt(canvas.getContext("2d"), px, px, true);
      var png = canvas.toDataURL("image/png");
      if (png.length <= 930000) return png;
    }
    canvas.width = 1000;
    canvas.height = 1000;
    drawArt(canvas.getContext("2d"), 1000, 1000, true);
    return canvas.toDataURL("image/jpeg", 0.86);
  }

  formHost.innerHTML =
    '<p class="design-notice">' +
    "Create the artwork here. BAGGI saves a print-ready PNG and hands it to Inklar for making — no API key or card charge at this step." +
    "</p>" +
    '<form class="design-form studio-form" id="studio-form">' +
    '<label class="field"><span>What are you making?</span>' +
    '<select id="studio-product">' +
    products.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === product.id ? " selected" : "") + ">" +
        esc(p.name) + "</option>";
    }).join("") +
    "</select></label>" +
    '<div class="studio-grid">' +
    '<label class="field"><span>Size</span><select id="studio-size">' +
    sizesFor(product).map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
    }).join("") +
    "</select></label>" +
    '<label class="field"><span>Item colour</span><input id="studio-item-color" type="text" maxlength="40" value="' +
    esc(state.itemColor) + '"></label>' +
    "</div>" +
    '<label class="field"><span>Words on the design</span><textarea id="studio-text" rows="2" maxlength="120" placeholder="e.g. BAGGI OR DIE"></textarea></label>' +
    '<div class="studio-grid">' +
    '<label class="field"><span>Text size <output id="studio-font-output">' + state.fontSize + "</output></span>" +
    '<input id="studio-font" type="range" min="40" max="180" value="' + state.fontSize + '"></label>' +
    '<label class="field"><span>Text colour</span><input id="studio-text-color" type="color" value="' + esc(state.textColor) + '"></label>' +
    "</div>" +
    '<label class="field"><span>Upload artwork (PNG/JPG, optional)</span>' +
    '<input id="studio-image" type="file" accept="image/png,image/jpeg"></label>' +
    '<div class="studio-grid">' +
    '<label class="field"><span>Artwork size <output id="studio-scale-output">100%</output></span>' +
    '<input id="studio-scale" type="range" min="40" max="160" value="100"></label>' +
    '<label class="field"><span>Left / right <output id="studio-x-output">50%</output></span>' +
    '<input id="studio-x" type="range" min="10" max="90" value="50"></label>' +
    '<label class="field"><span>Up / down <output id="studio-y-output">50%</output></span>' +
    '<input id="studio-y" type="range" min="10" max="90" value="50"></label>' +
    '<label class="field"><span>Rotate <output id="studio-rotate-output">0°</output></span>' +
    '<input id="studio-rotate" type="range" min="-30" max="30" value="0"></label>' +
    "</div>" +
    '<fieldset class="field"><legend>Design background</legend>' +
    '<label class="radio-line"><input type="radio" name="studio-bg" value="transparent" checked> Transparent (best for printing)</label>' +
    '<label class="radio-line"><input type="radio" name="studio-bg" value="solid"> Solid colour</label>' +
    '<input id="studio-bg-color" type="color" value="' + esc(state.backgroundColor) + '">' +
    "</fieldset>" +
    '<fieldset class="field"><legend>Where should the finished piece go?</legend>' +
    '<div class="studio-grid">' +
    '<label class="field"><span>Name</span><input id="ship-name" type="text" maxlength="100" required></label>' +
    '<label class="field"><span>Phone</span><input id="ship-phone" type="text" maxlength="30"></label>' +
    '<label class="field"><span>Address</span><input id="ship-address" type="text" maxlength="300" required></label>' +
    '<label class="field"><span>City</span><input id="ship-city" type="text" maxlength="100" required></label>' +
    '<label class="field"><span>State</span><input id="ship-state" type="text" maxlength="100" required></label>' +
    '<label class="field"><span>Postcode</span><input id="ship-postcode" type="text" maxlength="20"></label>' +
    "</div></fieldset>" +
    '<div class="studio-actions">' +
    '<button type="submit" class="btn btn-primary btn-lg" id="studio-send">' +
    esc(provider.ctaLabel || "Save design for Inklar") + "</button>" +
    '<button type="button" class="btn btn-outline btn-lg" id="studio-download">Download design PNG</button>' +
    '<a class="btn btn-outline btn-lg" id="studio-wa" target="_blank" rel="noreferrer" href="#">Ask on WhatsApp</a>' +
    "</div>" +
    '<div id="studio-status" class="studio-status" role="status" aria-live="polite"></div>' +
    "</form>";

  previewHost.innerHTML =
    '<p class="preview-label">Design preview — made on BAGGI</p>' +
    '<canvas id="studio-preview-canvas" class="studio-canvas" width="' + size + '" height="' + size +
    '" aria-label="Live preview of your custom design"></canvas>' +
    '<p class="preview-meta" id="studio-preview-meta"></p>' +
    '<p class="design-notice">The PNG above is what gets sent for making. BAGGI confirms price and payment before production.</p>';

  var el = function (id) { return document.getElementById(id); };

  function updateMeta() {
    var meta = el("studio-preview-meta");
    if (meta) meta.textContent = [product.name, state.size, state.itemColor].filter(Boolean).join(" · ");
    var wa = el("studio-wa");
    if (wa) {
      wa.href = waUrl(
        "Hi " + (cfg.brand && cfg.brand.name || "BAGGI") + "! I made a design on your site for the " +
        product.name + " (" + state.size + "). Design: " +
        (state.text.trim() || "see the uploaded artwork") + ". Can you confirm the one-off order?"
      );
    }
  }

  function bindRange(id, key, outputId, suffix) {
    var input = el(id);
    var output = el(outputId);
    if (!input) return;
    input.addEventListener("input", function () {
      state[key] = Number(input.value);
      if (output) output.textContent = input.value + (suffix || "");
      if (key === "fontSize") state.fontSize = state[key];
      if (key === "imageScale") state.imageScale = state[key] / 100;
      drawPreview();
    });
  }

  el("studio-product").addEventListener("change", function (e) {
    product = products.filter(function (p) { return p.id === e.target.value; })[0] || products[0];
    state.productId = product.id;
    state.itemColor = product.variant || "BAGGI";
    el("studio-item-color").value = state.itemColor;
    var sizeSelect = el("studio-size");
    sizeSelect.innerHTML = sizesFor(product).map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + "</option>";
    }).join("");
    state.size = sizesFor(product)[0];
    productImage.onload = drawPreview;
    productImage.src = "assets/" + product.image;
    updateMeta();
    drawPreview();
  });
  el("studio-size").addEventListener("change", function (e) { state.size = e.target.value; updateMeta(); });
  el("studio-item-color").addEventListener("input", function (e) { state.itemColor = e.target.value; updateMeta(); });
  el("studio-text").addEventListener("input", function (e) { state.text = e.target.value; drawPreview(); });
  el("studio-text-color").addEventListener("input", function (e) { state.textColor = e.target.value; drawPreview(); });
  el("studio-bg-color").addEventListener("input", function (e) { state.backgroundColor = e.target.value; drawPreview(); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="studio-bg"]'), function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) { state.backgroundMode = radio.value; drawPreview(); }
    });
  });
  el("studio-image").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) {
      setStatus("Choose a PNG or JPG image.", true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var image = new Image();
      image.onload = function () { uploadImage = image; drawPreview(); };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  bindRange("studio-font", "fontSize", "studio-font-output", "");
  bindRange("studio-scale", "imageScale", "studio-scale-output", "%");
  bindRange("studio-x", "x", "studio-x-output", "%");
  bindRange("studio-y", "y", "studio-y-output", "%");
  bindRange("studio-rotate", "rotate", "studio-rotate-output", "°");

  function setStatus(text, isError) {
    var host = el("studio-status");
    if (!host) return;
    host.className = "studio-status" + (isError ? " is-error" : "");
    host.textContent = text;
  }

  el("studio-download").addEventListener("click", function () {
    var link = document.createElement("a");
    link.href = artworkDataUrl();
    link.download = "baggi-" + state.productId + "-design.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  function shipping() {
    return {
      name: clean(el("ship-name").value, 100),
      phone: clean(el("ship-phone").value, 30),
      address: clean(el("ship-address").value, 300),
      city: clean(el("ship-city").value, 100),
      state: clean(el("ship-state").value, 100),
      postcode: clean(el("ship-postcode").value, 20),
      country: "NG"
    };
  }

  var statusCopy = {
    saved_for_inklar: "Design saved on BAGGI. Our team will hand the PNG to Inklar for making; BAGGI confirms price and payment before production.",
    inklar_error: "Design saved on BAGGI, but the Inklar handoff record failed. Ask us on WhatsApp."
  };

  el("studio-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var button = el("studio-send");
    button.disabled = true;
    button.textContent = "Saving design…";
    setStatus("Saving your design…");
    try {
      var response = await fetch("/api/custom-production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: state.productId,
          size: state.size,
          color: state.itemColor,
          designText: state.text,
          quantity: 1,
          artwork: artworkDataUrl(),
          customer: { name: el("ship-name").value, phone: el("ship-phone").value },
          shipping: shipping()
        })
      });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the design.");
      var message = statusCopy[data.status] || data.message || "Design saved on BAGGI.";
      if (data.id) message += " Reference: " + data.id + ".";
      setStatus(message, data.status === "inklar_error");
      if (data.status === "saved_for_inklar" && provider.storeUrl) {
        var host = el("studio-status");
        if (!host) return;
        var link = document.createElement("a");
        link.className = "studio-store-link";
        link.href = provider.storeUrl;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.textContent = "See BAGGI on Inklar";
        host.appendChild(document.createTextNode(" "));
        host.appendChild(link);
      }
    } catch (err) {
      setStatus(err.message || "Could not send the design right now.", true);
    } finally {
      button.disabled = false;
      button.textContent = provider.ctaLabel || "Save design for Inklar";
    }
  });

  updateMeta();
  drawPreview();
})();
