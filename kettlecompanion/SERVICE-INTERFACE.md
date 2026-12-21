# Compact service/test interface

Assisted-by: Briar. Draft interface for jig design, not validated test hardware.

Thirteen unpopulated 0.8 mm copper pads on 1.27 mm centres. Copper envelope
5.88 × 3.34 mm, about half the area of the original ten-pad 2.54 mm grid.
No fitted connector, standard ARM cable pinout or additional per-board BOM parts.
Coordinates are mm from the native PCB's top-left, viewed from the component
side. A fixture approaching from above uses this view, not a mirrored bottom view.

| Pad | Signal | X | Y | Jig use |
| --- | --- | ---: | ---: | --- |
| TP1 | GND | 10.160 | 22.735 | Power/signal return |
| TP2 | 3.3 V | 11.430 | 22.735 | Voltage reference/sense, not normal power injection |
| TP3 | CHIP_PU | 12.700 | 22.735 | Reset: open-drain pull low |
| TP4 | BOOT_N / GPIO0 | 13.970 | 22.735 | ROM boot strap: open-drain pull low |
| TP5 | UART_TX | 15.240 | 22.735 | Board transmit; 3.3 V logic |
| TP6 | UART_RX | 10.160 | 24.005 | Board receive; 3.3 V logic |
| TP7 | JTAG_TCK | 11.430 | 24.005 | External JTAG clock |
| TP8 | JTAG_TMS | 12.700 | 24.005 | External JTAG mode |
| TP9 | JTAG_TDI | 13.970 | 24.005 | External JTAG data in |
| TP10 | JTAG_TDO | 15.240 | 24.005 | External JTAG data out |
| TP11 | VBUS | 11.430 | 25.275 | Regulated, current-limited USB 5 V input |
| TP12 | USB_DM_PORT | 12.700 | 25.275 | USB D−, connector-side net |
| TP13 | USB_DP_PORT | 13.970 | 25.275 | USB D+, connector-side net |

RESET/BOOT access already existed; only the last three nets were added.
The new native schematic export confirms all existing pin nets unchanged.
Native PCB and schematic both use the compact pad footprint (50 footprints,
35 fitted components, 13 test pads, two DNP tuning footprints, 171 pad/net pairs).

## Sourceable jig contacts

- Probe: [Harwin P13-0123](https://www.harwin.com/products/P13-0123),
  0.5 mm spear tip, 0.68 mm barrel, 16.35 mm overall, 2.65 mm full travel.
- Matching solder sleeve: [Harwin S13-503](https://www.harwin.com/products/S13-503),
  0.97 mm stated outside diameter, 17.75 mm overall, 30 AWG termination.
- Harwin explicitly specifies the pair for minimum 1.27 mm spacing.
  Drawing P13-XX23 and instruction sheet IS-41 are the fixture references.
  [Instructions](https://content.harwin.com/m/2f741dfef029b620/original/IS-41-IS-41-ATE-Spring-Probes-Instruction-Sheet.pdf).

Observed 21 December 2026 via Harwin's Findchips availability panel, not a
supplier reservation or completed order:

| Distributor | P13-0123 probes shown | S13-503 sleeves shown |
| --- | ---: | ---: |
| Mouser | 9,117 | 22,605 |
| RS | 200 | 1,500 |
| TTI Europe | 1,000 | 1,000 |
| Anglia | 348 | 2 |

The manufacturer feed showed Farnell sleeve stock of 62, with indicative
GBP 1.35 each at ten. Probe pricing at ten was shown as USD 2.90 each from
Onlinecomponents, not a UK landed quote. VAT, delivery, region, minimum order
and actual checkout availability remain unverified. DigiKey's direct page hit
an anti-bot check; its search snippet was not used as verified stock.
For one fully populated jig, allow 13 probes and 13 sleeves plus spares.

## Fixture limits and safe operation

- Use about two-thirds travel (1.77 mm), not the full-stroke hard stop.
  Datasheet force is 0.88 ± 0.18 N per pin there: all thirteen produce
  approximately 11.4 N nominal, up to 13.8 N at that stated tolerance.
  Provide a stiff back support and controlled compression; do not bend the PCB.
- A 0.5 mm head inside a 0.8 mm pad leaves only 0.15 mm radial landing margin.
  Registration, drilling, board tolerance and probe play must fit within that
  budget. The 0.97 mm sleeves leave 0.30 mm between adjacent sleeves; do not
  assume an ordinary printed 0.30 mm web is a sufficiently accurate mounting plate.
  Fixture alignment and practical contact yield remain untested.
- Start with unpowered board insertion; establish ground/reference before
  enabling current-limited 5 V. Disable power before removal. A jig power
  interlock must prevent simultaneous pogo VBUS and USB-C power; no extra
  on-board power-mux circuit has been added.
- The jig connects USB data to the same port-side nodes as J1, retaining the
  circuit's ESD/series path. Use a short differential pair with a nearby return;
  don't create long loose-wire stubs or attach a second USB host at J1.
- Pull BOOT low, pulse RESET low and release RESET while BOOT remains low;
  release BOOT after the ROM strap-sampling interval. Confirm timing against
  Espressif requirements and measure it on the prototype before automating.
  Never drive CHIP_PU/BOOT high from a 5 V jig. Do not drive an unpowered MCU
  through UART/JTAG/data probes; match debug logic to the sensed 3.3 V rail.
- Pointed probes are a practical first-prototype option for HASL pads. Surface
  finish, compression, wear/contact reliability and USB signal quality need
  physical tests; sourcing alone is not fixture qualification.
