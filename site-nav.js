(() => {
  const el = document.getElementById("siteNav");
  if (!el) return;

  const SHOW_WIP_KEY = "aesl-concepts-show-wip";
  const root = (el.dataset.root || "./").replace(/\/?$/, "/");
  const concept = el.dataset.concept || "";
  const mode = el.dataset.mode || "gallery";

  const concepts = [
    {
      id: "kettlecompanion",
      label: "KettleCompanion",
      maturity: "wip",
      look: `${root}kettlecompanion/`,
      inspect: `${root}kettlecompanion/`,
      still: `${root}kettlecompanion/still.png`,
    },
    {
      id: "slim",
      label: "Slim",
      maturity: "public",
      look: `${root}handheld/`,
      inspect: `${root}handheld/assembly.html`,
      still: `${root}still.html?c=slim`,
    },
    {
      id: "eth",
      label: "POE",
      maturity: "public",
      look: `${root}handheld-eth/`,
      inspect: `${root}handheld-eth/assembly.html`,
      eval: `${root}handheld-eth/fea/`,
      still: `${root}still.html?c=eth`,
    },
    {
      id: "active-booking-screen",
      label: "Booking",
      maturity: "public",
      live: `${root}active-booking-screen/`,
    },
    {
      id: "linux-screen",
      label: "Linux",
      maturity: "public",
      live: `${root}linux-screen/`,
    },
    {
      id: "manufacturing-demonstration",
      label: "Manufacturing",
      maturity: "public",
      live: `${root}manufacturing-demonstration/`,
    },
    {
      id: "max-pad-tactical-tablet",
      label: "MAX Pad",
      maturity: "public",
      live: `${root}max-pad-tactical-tablet/`,
    },
    {
      id: "can-it-run-freedoom",
      label: "Freedoom PoE",
      maturity: "public",
      live: `${root}can-it-run-freedoom/`,
    },
    {
      id: "eink-imx93",
      label: "Eink",
      maturity: "wip",
      look: `${root}eink-imx93/`,
      inspect: `${root}eink-imx93/assembly.html`,
      still: `${root}still.html?c=eink-imx93`,
    },
    {
      id: "wireless-mems",
      label: "Wireless MEMS",
      maturity: "wip",
      look: `${root}wireless-mems/`,
      inspect: `${root}wireless-mems/assembly.html`,
      still: `${root}still.html?c=wireless-mems`,
    },
    {
      id: "flexi-sensor",
      label: "Flexi Sensor",
      maturity: "wip",
      look: `${root}flexi-sensor/`,
      inspect: `${root}flexi-sensor/assembly.html`,
      still: `${root}still.html?c=flexi-sensor`,
    },
    {
      id: "flexi-mems-controller",
      label: "Flexi Ctrl",
      maturity: "wip",
      look: `${root}flexi-mems-controller/`,
      inspect: `${root}flexi-mems-controller/assembly.html`,
      still: `${root}still.html?c=flexi-mems-controller`,
    },
    {
      id: "flexi-16-mems",
      label: "Flexi 16",
      maturity: "wip",
      look: `${root}flexi-16-mems/`,
      inspect: `${root}flexi-16-mems/assembly.html`,
      still: `${root}still.html?c=flexi-16-mems`,
    },
  ];

  const readShowWip = () => {
    try {
      return localStorage.getItem(SHOW_WIP_KEY) === "1";
    } catch (_) {
      return false;
    }
  };

  const visibleConcepts = (showWip) =>
    concepts.filter(
      (c) => c.maturity !== "wip" || showWip || c.id === concept
    );

  const conceptHref = (c) => {
    if (mode === "inspect" && c.inspect) return c.inspect;
    if (mode === "live" && c.live) return c.live;
    if (mode === "eval" && c.eval) return c.eval;
    if (mode === "still" && c.still) return c.still;
    return c.look || c.live;
  };
  const modeHref = (m) => {
    const cur = concepts.find((c) => c.id === concept);
    if (!cur) return `${root}`;
    if (m === "inspect") return cur.inspect;
    if (m === "live") return cur.live || cur.look;
    if (m === "eval") return cur.eval || cur.look;
    if (m === "still") return cur.still;
    return cur.look || cur.live;
  };

  const pill = (href, label, current) =>
    `<a class="site-nav__pill${current ? " is-current" : ""}" href="${href}"${current ? ' aria-current="page"' : ""}>${label}</a>`;

  const render = () => {
    const showWip = readShowWip();
    const shown = visibleConcepts(showWip);
    const brandHref = `${root}`;
    const conceptPills = [
      pill(brandHref, "Gallery", mode === "gallery" || !concept),
      ...shown.map((c) => {
        const label =
          c.maturity === "wip" && showWip ? `${c.label} · WIP` : c.label;
        return pill(conceptHref(c), label, c.id === concept);
      }),
    ].join("");

    const cur = concepts.find((c) => c.id === concept);
    // Order (Alex 2026-08-06): Look · Still · Inspect · Evaluate
    // Gallery / concept pills default to Look; Still is secondary.
    const modeBlock = concept
      ? `<div class="site-nav__modes" role="navigation" aria-label="Mode">${
          cur?.look ? pill(modeHref("look"), "Look", mode === "look") : ""
        }${
          cur?.live
            ? pill(modeHref("live"), "Live UX", mode === "live")
            : ""
        }${
          cur?.still ? pill(modeHref("still"), "Still", mode === "still") : ""
        }${
          cur?.inspect ? pill(modeHref("inspect"), "Inspect", mode === "inspect") : ""
        }${
          cur?.eval
            ? pill(modeHref("eval"), "Evaluate", mode === "eval")
            : ""
        }</div>`
      : "";

    el.innerHTML = `
    <div class="site-nav__row">
      <a class="site-nav__brand" href="${brandHref}">
        <span class="site-nav__brand-full">Active-ESL <span>concepts</span></span>
        <span class="site-nav__brand-short">AESL <span>concepts</span></span>
      </a>
      <div class="site-nav__concepts" role="navigation" aria-label="Concepts">${conceptPills}</div>
    </div>
    ${modeBlock}
  `;
    document.body.classList.add("has-site-nav");
  };

  render();
  window.addEventListener("aesl-show-wip", render);
  window.addEventListener("storage", (ev) => {
    if (ev.key === SHOW_WIP_KEY) render();
  });
})();
