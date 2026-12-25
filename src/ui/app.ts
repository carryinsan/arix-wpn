import { AMMUNITION_CATALOG } from '../ammunition/catalog';
import { ARMOR_CATALOG, ARMOR_COSMETIC_SKINS, BACKPACK_ATTACHMENTS } from '../armor/catalog';
import { ATTACHMENT_CATALOG } from '../attachments/catalog';
import {
  ArsenalSoundEngine,
  computeAcousticMix,
  type AcousticContext,
  type WeaponAudioEvent,
} from '../audio/soundEngine';
import { BACKPACK_TIERS, InventoryManager } from '../inventory/inventorySystem';
import { MEDICAL_CATALOG } from '../medical/catalog';
import { runBalanceAudit } from '../quality/balanceAuditor';
import { Arsenal3DViewer, type ViewerTelemetry } from '../rendering/arsenalViewer';
import { computeEffectiveStats, sampleBallisticCurve } from '../weapons/ballistics';
import { WEAPON_CATALOG, WEAPON_CATEGORIES, getWeaponById } from '../weapons/catalog';
import {
  ARSENAL_VERSION,
  type AttachmentSlot,
  type EquippedAttachments,
  type WeaponCategory,
} from '../weapons/types';

type TabId = 'armory' | 'inventory' | 'audio' | 'qa';

export class ArsenalWorkbenchApp {
  private root: HTMLElement;
  private activeTab: TabId = 'armory';
  private filterCategory: WeaponCategory | 'ALL' = 'ALL';
  private selectedWeaponId = 'ar_viper';
  private compareWeaponId = 'ar_striker';
  private equippedAttachments: EquippedAttachments = {
    optic: 'att_red_dot',
    underbarrel: 'att_foregrip',
  };
  private inventory = new InventoryManager();
  private sound = new ArsenalSoundEngine();
  private viewer: Arsenal3DViewer | null = null;
  private telemetry: ViewerTelemetry = {
    triangles: 0,
    drawCalls: 0,
    loadedModelPath: '',
    attachedCount: 0,
  };
  private acoustic: AcousticContext = {
    environment: 'outdoor',
    distanceMeters: 25,
    occluded: false,
    suppressed: false,
    material: 'concrete',
  };
  private lastAudioStatus = 'Ready — select any weapon event to audition acoustic mix.';
  private statusNotice = '';
  private draggedUid: string | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.render();
  }

  private render(): void {
    const weapon = getWeaponById(this.selectedWeaponId) ?? WEAPON_CATALOG[0];
    this.root.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="brand">
            <img src="./icons/ui_arsenal.svg" alt="VEYRA: ARSENAL" />
            <div>
              <h1>VEYRA: ARSENAL</h1>
              <div class="sub">v${ARSENAL_VERSION} &bull; 40 Weapons &bull; 9 Attachments &bull; 7 Ammo &bull; 7 Medical &bull; 65 3D GLBs</div>
            </div>
          </div>
          <nav class="nav-tabs">
            <button class="tab-btn ${this.activeTab === 'armory' ? 'active' : ''}" data-tab="armory">1. Armory &amp; 3D Inspector</button>
            <button class="tab-btn ${this.activeTab === 'inventory' ? 'active' : ''}" data-tab="inventory">2. Tactical Inventory</button>
            <button class="tab-btn ${this.activeTab === 'audio' ? 'active' : ''}" data-tab="audio">3. Audio Studio</button>
            <button class="tab-btn ${this.activeTab === 'qa' ? 'active' : ''}" data-tab="qa">4. Balance &amp; QA Audit</button>
          </nav>
        </header>
        <div id="tab-content"></div>
        <footer class="disclaimer">
          All numerical weapon, ballistic, armor, and medical values in VEYRA: ARSENAL are fictional game-balancing parameters, not real-world specifications.
        </footer>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as TabId;
        if (this.activeTab !== 'armory' && this.viewer) {
          this.viewer.dispose();
          this.viewer = null;
        }
        this.render();
      });
    });

    const content = this.root.querySelector<HTMLElement>('#tab-content')!;
    if (this.activeTab === 'armory') this.renderArmory(content, weapon.id);
    else if (this.activeTab === 'inventory') this.renderInventory(content);
    else if (this.activeTab === 'audio') this.renderAudioStudio(content, weapon.id);
    else this.renderQaAudit(content);
  }

  private renderArmory(host: HTMLElement, weaponId: string): void {
    const weapon = getWeaponById(weaponId) ?? WEAPON_CATALOG[0];
    const eff = computeEffectiveStats(weapon, this.equippedAttachments);
    const compare = getWeaponById(this.compareWeaponId) ?? WEAPON_CATALOG[1];
    const cmpEff = computeEffectiveStats(compare, {});
    const filtered = this.filterCategory === 'ALL'
      ? WEAPON_CATALOG
      : WEAPON_CATALOG.filter((w) => w.category === this.filterCategory);

    const slots: AttachmentSlot[] = ['optic', 'muzzle', 'underbarrel', 'magazine', 'stock', 'rail'];
    const curve = sampleBallisticCurve(eff, Math.max(100, eff.effectiveRange * 2), 5);

    host.innerHTML = `
      <div class="main-grid">
        <aside class="card">
          <h2>Arsenal Catalog (${filtered.length} / ${WEAPON_CATALOG.length})</h2>
          <div class="chip-row">
            <button class="chip ${this.filterCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">All</button>
            ${WEAPON_CATEGORIES.map(
              (c) => `<button class="chip ${this.filterCategory === c ? 'active' : ''}" data-cat="${c}">${c}</button>`
            ).join('')}
          </div>
          <div class="weapon-list">
            ${filtered
              .map(
                (w) => `
              <button class="weapon-row ${w.id === weapon.id ? 'selected' : ''}" data-wid="${w.id}">
                <img src="./${w.icon}" alt="${w.name}" />
                <div class="meta">
                  <div class="name">${w.name}</div>
                  <div class="role">${w.category} &bull; ${w.role}</div>
                </div>
                <span class="badge">${w.rarity}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </aside>

        <section class="card">
          <h2>3D Weapon Workbench &mdash; ${weapon.name} (${weapon.role})</h2>
          <div class="viewport-wrap">
            <div id="viewer-canvas" style="width:100%;height:100%"></div>
            <div class="viewport-overlay">
              <span id="viewer-model-label">${weapon.model}</span>
              <span id="viewer-tri-label">Loading 3D GLB...</span>
            </div>
          </div>
          <div class="btn-row">
            <button class="btn primary" data-anim="fire">Fire Recoil</button>
            <button class="btn" data-anim="reload">Reload</button>
            <button class="btn" data-anim="equip">Equip</button>
            <button class="btn" data-anim="empty">Empty Click</button>
            <button class="btn" data-anim="inspect">Inspect 360</button>
            <button class="btn" id="btn-turntable">Toggle Turntable</button>
            <button class="btn" id="btn-wireframe">Wireframe</button>
          </div>

          <h3>3D Attachment Customizer (Live Mounts &amp; Trade-Offs)</h3>
          <div class="slot-grid" style="margin-bottom:12px;">
            ${slots
              .map((slot) => {
                const options = ATTACHMENT_CATALOG.filter(
                  (a) => a.slot === slot && weapon.compatibleAttachments.includes(a.id)
                );
                const cur = this.equippedAttachments[slot] ?? '';
                return `
                  <div class="inv-item">
                    <div style="font-size:11px;color:var(--muted);text-transform:uppercase">${slot}</div>
                    <select data-att-slot="${slot}" ${options.length === 0 ? 'disabled' : ''}>
                      <option value="">${options.length === 0 ? 'Not Supported' : 'None (Stock)'}</option>
                      ${options
                        .map(
                          (o) => `<option value="${o.id}" ${cur === o.id ? 'selected' : ''}>${o.name}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                `;
              })
              .join('')}
          </div>

          <h3>Fictional Ballistic Drop &amp; Armor Penetration Curve</h3>
          <table class="table">
            <thead>
              <tr><th>Distance</th><th>Gravity Drop</th><th>Base Damage</th><th>vs Lv2 Vest (40%)</th><th>vs Lv3 Vest (60%)</th></tr>
            </thead>
            <tbody>
              ${curve
                .map(
                  (pt) => `
                <tr>
                  <td>${pt.distanceMeters} m</td>
                  <td>${pt.dropMeters} m</td>
                  <td>${pt.damageAtDistance}</td>
                  <td>${pt.damageVsLv2Vest}</td>
                  <td>${pt.damageVsLv3Vest}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </section>

        <aside class="card">
          <h2>Combat Stats &amp; Pros/Cons</h2>
          ${this.statBar('Damage', eff.damage, 125, `${eff.damage}`)}
          ${this.statBar('Accuracy', eff.accuracy, 100, `${eff.accuracy}/100`)}
          ${this.statBar('Eff. Range', eff.effectiveRange, 280, `${eff.effectiveRange}m`)}
          ${this.statBar('Mag / Reserve', eff.magazineCapacity, 100, `${eff.magazineCapacity}/${eff.reserveCapacity}`)}
          ${this.statBar('Fire Rate', eff.fireRateRPM, 1100, `${eff.fireRateRPM} RPM`)}
          ${this.statBar('Reload Speed', Math.max(0, 6 - eff.reloadDuration), 6, `${eff.reloadDuration}s`)}
          ${this.statBar('Gravity Drop', Math.max(0, 2 - eff.gravityDrop), 2, `${eff.gravityDrop}x`)}
          ${this.statBar('Penetration', eff.penetrationLevel, 5, `Lv ${eff.penetrationLevel}`)}
          ${this.statBar('Recoil', eff.recoil, 100, `${eff.recoil}/100`)}
          ${this.statBar('Stability', eff.stability, 100, `${eff.stability}/100`)}
          ${this.statBar('Weight', Math.max(0, 9 - eff.weight), 9, `${eff.weight} kg`)}

          <div style="font-size:11px;color:var(--muted);margin-top:6px;">
            Ammo: <strong style="color:var(--text)">${eff.ammoType}</strong> &bull;
            Modes: <strong style="color:var(--text)">${weapon.fireModes.join('/')}</strong> &bull;
            DPS: <strong style="color:var(--accent)">${eff.estimatedDPS}</strong>
          </div>

          <div class="pros-cons">
            <div class="pro-box">
              <strong style="color:var(--good)">PROS</strong>
              <ul>${weapon.pros.map((p) => `<li>${p}</li>`).join('')}</ul>
            </div>
            <div class="con-box">
              <strong style="color:var(--bad)">CONS</strong>
              <ul>${weapon.cons.map((c) => `<li>${c}</li>`).join('')}</ul>
            </div>
          </div>

          <h3 style="margin-top:14px;">Head-to-Head Trade-Off Comparison</h3>
          <div style="margin-bottom:8px;">
            <select id="compare-select" style="width:100%;">
              ${WEAPON_CATALOG.map(
                (w) => `<option value="${w.id}" ${w.id === compare.id ? 'selected' : ''}>Compare vs: ${w.name} (${w.category})</option>`
              ).join('')}
            </select>
          </div>
          <table class="table">
            <thead><tr><th>Metric</th><th>${weapon.name}</th><th>${compare.name}</th></tr></thead>
            <tbody>
              <tr><td>Damage</td><td>${eff.damage}</td><td>${cmpEff.damage}</td></tr>
              <tr><td>Accuracy</td><td>${eff.accuracy}</td><td>${cmpEff.accuracy}</td></tr>
              <tr><td>Range</td><td>${eff.effectiveRange}m</td><td>${cmpEff.effectiveRange}m</td></tr>
              <tr><td>Reload</td><td>${eff.reloadDuration}s</td><td>${cmpEff.reloadDuration}s</td></tr>
              <tr><td>Penetration</td><td>Lv ${eff.penetrationLevel}</td><td>Lv ${cmpEff.penetrationLevel}</td></tr>
              <tr><td>Recoil / Weight</td><td>${eff.recoil} / ${eff.weight}kg</td><td>${cmpEff.recoil} / ${cmpEff.weight}kg</td></tr>
            </tbody>
          </table>
        </aside>
      </div>
    `;

    host.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        this.filterCategory = b.dataset.cat as WeaponCategory | 'ALL';
        this.render();
      });
    });

    host.querySelectorAll<HTMLButtonElement>('[data-wid]').forEach((b) => {
      b.addEventListener('click', () => {
        this.selectedWeaponId = b.dataset.wid!;
        const nextW = getWeaponById(this.selectedWeaponId)!;
        // Strip incompatible attachments on weapon switch
        for (const [k, v] of Object.entries(this.equippedAttachments)) {
          if (v && !nextW.compatibleAttachments.includes(v)) {
            delete this.equippedAttachments[k as AttachmentSlot];
          }
        }
        this.render();
      });
    });

    host.querySelectorAll<HTMLSelectElement>('[data-att-slot]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const slot = sel.dataset.attSlot as AttachmentSlot;
        if (sel.value) this.equippedAttachments[slot] = sel.value;
        else delete this.equippedAttachments[slot];
        this.render();
      });
    });

    host.querySelector<HTMLSelectElement>('#compare-select')?.addEventListener('change', (e) => {
      this.compareWeaponId = (e.target as HTMLSelectElement).value;
      this.render();
    });

    const canvasHost = host.querySelector<HTMLElement>('#viewer-canvas')!;
    if (this.viewer) this.viewer.dispose();
    this.viewer = new Arsenal3DViewer(canvasHost, (t) => {
      this.telemetry = t;
      const triEl = host.querySelector('#viewer-tri-label');
      if (triEl) {
        triEl.textContent = `${t.triangles} tris | ${t.attachedCount} attachments mounted`;
      }
    });
    void this.viewer.loadWeapon(weapon, this.equippedAttachments);

    host.querySelectorAll<HTMLButtonElement>('[data-anim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = btn.dataset.anim as WeaponAudioEvent;
        this.viewer?.triggerAnimation(a === 'suppressed_fire' ? 'fire' : (a as 'fire'), eff.recoil / 100);
        void this.sound.playEvent(weapon, a === 'fire' && eff.suppressedAudio ? 'suppressed_fire' : a, {
          ...this.acoustic,
          suppressed: eff.suppressedAudio,
        });
      });
    });

    let tt = false;
    host.querySelector('#btn-turntable')?.addEventListener('click', () => {
      tt = !tt;
      this.viewer?.setTurntable(tt);
    });
    let wf = false;
    host.querySelector('#btn-wireframe')?.addEventListener('click', () => {
      wf = !wf;
      this.viewer?.setWireframe(wf);
    });
  }

  private renderInventory(host: HTMLElement): void {
    const st = this.inventory.getState();
    const cap = this.inventory.getCapacityStatus();
    const primary = st.primary ? getWeaponById(st.primary.weaponId) : null;
    const secondary = st.secondary ? getWeaponById(st.secondary.weaponId) : null;
    const sidearm = st.sidearm ? getWeaponById(st.sidearm.weaponId) : null;
    const helmet = st.helmet ? ARMOR_CATALOG.find((a) => a.id === st.helmet!.armorId) : null;
    const vest = st.vest ? ARMOR_CATALOG.find((a) => a.id === st.vest!.armorId) : null;

    host.innerHTML = `
      <div class="main-grid">
        <aside class="card">
          <h2>Equipped Loadout (10 Slot System)</h2>
          ${this.statusNotice ? `<div class="badge" style="display:block;margin-bottom:8px;color:var(--accent)">${this.statusNotice}</div>` : ''}
          <div class="inv-item" style="margin-bottom:8px;">
            <strong>Primary:</strong> ${primary ? `${primary.name} (${primary.category})` : 'Empty'}
            <div style="font-size:11px;color:var(--muted)">Attachments: ${Object.values(st.primary?.attachments ?? {}).length}</div>
          </div>
          <div class="inv-item" style="margin-bottom:8px;">
            <strong>Secondary:</strong> ${secondary ? `${secondary.name} (${secondary.category})` : 'Empty'}
            <div style="font-size:11px;color:var(--muted)">Attachments: ${Object.values(st.secondary?.attachments ?? {}).length}</div>
          </div>
          <div class="btn-row">
            <button class="btn primary" id="btn-swap-weapons">Swap Primary / Secondary</button>
          </div>
          <div class="inv-item" style="margin-bottom:8px;">
            <strong>Sidearm:</strong> ${sidearm ? sidearm.name : 'Empty'}
          </div>

          <h3>Armor &amp; Skins</h3>
          <div class="inv-item" style="margin-bottom:8px;">
            <div><strong>Helmet:</strong> ${helmet ? `${helmet.name} (${st.helmet!.currentDurability}/${helmet.maxDurability})` : 'None'}</div>
            <select id="sel-helmet">
              ${ARMOR_CATALOG.filter((a) => a.slot === 'helmet').map(
                (a) => `<option value="${a.id}" ${st.helmet?.armorId === a.id ? 'selected' : ''}>${a.name} (Prot ${a.protection})</option>`
              ).join('')}
            </select>
            <select id="sel-helmet-skin">
              ${ARMOR_COSMETIC_SKINS.map(
                (s) => `<option value="${s.id}" ${st.helmet?.skinId === s.id ? 'selected' : ''}>Skin: ${s.name}</option>`
              ).join('')}
            </select>
          </div>

          <div class="inv-item" style="margin-bottom:8px;">
            <div><strong>Vest:</strong> ${vest ? `${vest.name} (${st.vest!.currentDurability}/${vest.maxDurability})` : 'None'}</div>
            <select id="sel-vest">
              ${ARMOR_CATALOG.filter((a) => a.slot === 'vest').map(
                (a) => `<option value="${a.id}" ${st.vest?.armorId === a.id ? 'selected' : ''}>${a.name} (Prot ${a.protection})</option>`
              ).join('')}
            </select>
            <select id="sel-vest-skin">
              ${ARMOR_COSMETIC_SKINS.map(
                (s) => `<option value="${s.id}" ${st.vest?.skinId === s.id ? 'selected' : ''}>Skin: ${s.name}</option>`
              ).join('')}
            </select>
          </div>

          <h3>Backpack Tier &amp; Add-On</h3>
          <div class="inv-item">
            <select id="sel-backpack">
              ${BACKPACK_TIERS.map(
                (b) => `<option value="${b.id}" ${st.backpackId === b.id ? 'selected' : ''}>${b.name} (${b.capacityUnits}u)</option>`
              ).join('')}
            </select>
            <select id="sel-bp-att">
              <option value="">No Backpack Attachment</option>
              ${BACKPACK_ATTACHMENTS.map(
                (a) => `<option value="${a.id}" ${st.backpackAttachmentId === a.id ? 'selected' : ''}>${a.name} (+${a.bonusCapacity}u)</option>`
              ).join('')}
            </select>
          </div>
        </aside>

        <section class="card">
          <h2>Backpack Contents &mdash; ${cap.usedUnits} / ${cap.maxUnits} Units (${cap.utilizationPct}%) &bull; ${cap.totalWeightKg} kg</h2>
          <div class="stat-bar-bg" style="height:10px;margin-bottom:12px;">
            <div class="stat-bar-fill" style="width:${cap.utilizationPct}%"></div>
          </div>
          <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">
            Drag cards onto each other to reorder or merge stacks. Use Split, Drop, Equip, or Use Medical/Repair directly.
          </div>
          <div class="slot-grid">
            ${st.packItems
              .map(
                (item) => `
              <div class="inv-item" draggable="true" data-pack-uid="${item.uid}">
                <div class="inv-item-head">
                  <img src="./${item.icon}" alt="${item.name}" />
                  <div>
                    <div style="font-weight:600">${item.name}</div>
                    <div style="font-size:11px;color:var(--muted)">x${item.quantity} / ${item.maxStack} &bull; ${(item.unitVolume * item.quantity).toFixed(1)}u</div>
                  </div>
                </div>
                <div class="btn-row" style="margin:0;">
                  ${item.quantity > 1 ? `<button class="btn" data-split="${item.uid}">Split</button>` : ''}
                  ${item.category === 'medical' ? `<button class="btn primary" data-use-med="${item.uid}">Use</button>` : ''}
                  ${item.category === 'repair' ? `<button class="btn primary" data-use-rep="${item.uid}">Repair</button>` : ''}
                  ${item.category === 'attachments' ? `<button class="btn primary" data-attach-primary="${item.uid}">Mount Primary</button>` : ''}
                  <button class="btn" data-drop="${item.uid}">Drop</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <aside class="card">
          <h2>Player Vitals &amp; Ground Loot</h2>
          ${this.statBar('Health', st.vitals.health, st.vitals.maxHealth, `${st.vitals.health}/100`)}
          ${this.statBar('Stamina', st.vitals.stamina, st.vitals.maxStamina, `${st.vitals.stamina}/100`)}
          <div style="font-size:11px;color:var(--muted);margin-bottom:12px;">
            Active Recovery Bonus: +${st.vitals.activeRecoveryBonus} &bull; Stamina Bonus: +${st.vitals.activeStaminaBonus}
          </div>

          <h3>Nearby Ground Items (Click to Loot)</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${st.groundItems
              .map(
                (g) => `
              <div class="inv-item">
                <div class="inv-item-head">
                  <img src="./${g.icon}" alt="${g.name}" />
                  <div style="flex:1"><strong>${g.name}</strong> (x${g.quantity})</div>
                  <button class="btn primary" data-pickup="${g.uid}">Loot</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <h3>7 Medical Items Reference</h3>
          <table class="table">
            <thead><tr><th>Item</th><th>Effect</th></tr></thead>
            <tbody>
              ${MEDICAL_CATALOG.map((m) => `<tr><td>${m.name}</td><td>${m.effectSummary}</td></tr>`).join('')}
            </tbody>
          </table>
        </aside>
      </div>
    `;

    host.querySelector('#btn-swap-weapons')?.addEventListener('click', () => {
      this.inventory.swapPrimarySecondary();
      this.statusNotice = 'Swapped Primary and Secondary weapons.';
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-helmet')?.addEventListener('change', (e) => {
      this.inventory.equipArmor((e.target as HTMLSelectElement).value);
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-vest')?.addEventListener('change', (e) => {
      this.inventory.equipArmor((e.target as HTMLSelectElement).value);
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-helmet-skin')?.addEventListener('change', (e) => {
      this.inventory.setArmorSkin('helmet', (e.target as HTMLSelectElement).value);
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-vest-skin')?.addEventListener('change', (e) => {
      this.inventory.setArmorSkin('vest', (e.target as HTMLSelectElement).value);
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-backpack')?.addEventListener('change', (e) => {
      const res = this.inventory.equipBackpack((e.target as HTMLSelectElement).value as typeof st.backpackId);
      this.statusNotice = res.ok ? 'Backpack updated.' : (res.reason ?? 'Cannot change backpack');
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#sel-bp-att')?.addEventListener('change', (e) => {
      this.inventory.getState().backpackAttachmentId = (e.target as HTMLSelectElement).value || null;
      this.render();
    });

    host.querySelectorAll<HTMLButtonElement>('[data-split]').forEach((b) =>
      b.addEventListener('click', () => {
        this.inventory.splitStack(b.dataset.split!);
        this.render();
      })
    );
    host.querySelectorAll<HTMLButtonElement>('[data-drop]').forEach((b) =>
      b.addEventListener('click', () => {
        this.inventory.dropItem(b.dataset.drop!);
        this.render();
      })
    );
    host.querySelectorAll<HTMLButtonElement>('[data-pickup]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = this.inventory.pickupGroundItem(b.dataset.pickup!);
        this.statusNotice = r.ok ? 'Item looted.' : (r.reason ?? 'Full');
        this.render();
      })
    );
    host.querySelectorAll<HTMLButtonElement>('[data-use-med]').forEach((b) =>
      b.addEventListener('click', () => {
        this.inventory.useMedical(b.dataset.useMed!);
        this.statusNotice = 'Medical item applied to vitals.';
        this.render();
      })
    );
    host.querySelectorAll<HTMLButtonElement>('[data-use-rep]').forEach((b) =>
      b.addEventListener('click', () => {
        this.inventory.useRepairKit(b.dataset.useRep!);
        this.statusNotice = 'Armor repaired.';
        this.render();
      })
    );
    host.querySelectorAll<HTMLButtonElement>('[data-attach-primary]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = this.inventory.attachFromPack('primary', b.dataset.attachPrimary!);
        this.statusNotice = r.ok ? 'Attachment mounted on Primary.' : (r.reason ?? 'Incompatible');
        this.render();
      })
    );

    // Drag and drop reordering / stack merging
    host.querySelectorAll<HTMLElement>('[data-pack-uid]').forEach((card) => {
      card.addEventListener('dragstart', () => {
        this.draggedUid = card.dataset.packUid ?? null;
      });
      card.addEventListener('dragover', (e) => e.preventDefault());
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        if (this.draggedUid && card.dataset.packUid) {
          this.inventory.reorderPackItems(this.draggedUid, card.dataset.packUid);
          this.draggedUid = null;
          this.render();
        }
      });
    });
  }

  private renderAudioStudio(host: HTMLElement, weaponId: string): void {
    const weapon = getWeaponById(weaponId) ?? WEAPON_CATALOG[0];
    const previewMix = computeAcousticMix(weapon, this.acoustic.suppressed ? 'suppressed_fire' : 'fire', this.acoustic);
    const events: WeaponAudioEvent[] = [
      'fire', 'suppressed_fire', 'reload', 'equip', 'unequip', 'empty', 'inspect', 'switch', 'idle',
    ];

    host.innerHTML = `
      <div class="main-grid">
        <aside class="card">
          <h2>Acoustic Environment</h2>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <label>Weapon Profile
              <select id="aud-weapon" style="width:100%;margin-top:4px;">
                ${WEAPON_CATALOG.map((w) => `<option value="${w.id}" ${w.id === weapon.id ? 'selected' : ''}>${w.name} (${w.audioProfile})</option>`).join('')}
              </select>
            </label>
            <label>Environment
              <select id="aud-env" style="width:100%;margin-top:4px;">
                <option value="outdoor" ${this.acoustic.environment === 'outdoor' ? 'selected' : ''}>Outdoor Open Field</option>
                <option value="indoor" ${this.acoustic.environment === 'indoor' ? 'selected' : ''}>Indoor Concrete Hall</option>
              </select>
            </label>
            <label>Surface Material
              <select id="aud-mat" style="width:100%;margin-top:4px;">
                ${(['concrete', 'metal', 'dirt', 'wood'] as const).map(
                  (m) => `<option value="${m}" ${this.acoustic.material === m ? 'selected' : ''}>${m}</option>`
                ).join('')}
              </select>
            </label>
            <label>Listener Distance: <strong>${this.acoustic.distanceMeters} m</strong>
              <input id="aud-dist" type="range" min="0" max="350" value="${this.acoustic.distanceMeters}" style="width:100%;" />
            </label>
            <label><input id="aud-occ" type="checkbox" ${this.acoustic.occluded ? 'checked' : ''} /> Wall Occlusion Enabled</label>
            <label><input id="aud-sup" type="checkbox" ${this.acoustic.suppressed ? 'checked' : ''} /> Suppressor Mounted</label>
          </div>
        </aside>

        <section class="card">
          <h2>Audition 9 Weapon Sound Events &mdash; ${weapon.name}</h2>
          <div class="btn-row">
            ${events.map((ev) => `<button class="btn ${ev === 'fire' ? 'primary' : ''}" data-play-ev="${ev}">${ev.replace('_', ' ').toUpperCase()}</button>`).join('')}
          </div>
          <div class="inv-item" style="margin-bottom:14px;">
            <strong>Acoustic Status:</strong> ${this.lastAudioStatus}
          </div>
          <h3>Live Computed Spatial Mix</h3>
          <table class="table">
            <tbody>
              <tr><th>Audio Profile</th><td>${weapon.audioProfile} (${weapon.audioSample})</td></tr>
              <tr><th>Attenuated Gain</th><td>${previewMix.gain}</td></tr>
              <tr><th>Distance Low-Pass Cutoff</th><td>${previewMix.lowPassHz} Hz</td></tr>
              <tr><th>Reverb Wet Mix</th><td>${previewMix.reverbWet}</td></tr>
              <tr><th>Effective Audible Range</th><td>${previewMix.effectiveAudibleRangeMeters} m</td></tr>
            </tbody>
          </table>
        </section>

        <aside class="card">
          <h2>7 Ammunition Families</h2>
          <table class="table">
            <thead><tr><th>Ammo</th><th>Stack</th><th>Max Carry</th><th>Rarity</th></tr></thead>
            <tbody>
              ${AMMUNITION_CATALOG.map(
                (a) => `<tr><td>${a.name}</td><td>${a.stackLimit}</td><td>${a.maxCarriedQuantity}</td><td>${a.rarity}</td></tr>`
              ).join('')}
            </tbody>
          </table>
        </aside>
      </div>
    `;

    host.querySelector<HTMLSelectElement>('#aud-weapon')?.addEventListener('change', (e) => {
      this.selectedWeaponId = (e.target as HTMLSelectElement).value;
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#aud-env')?.addEventListener('change', (e) => {
      this.acoustic.environment = (e.target as HTMLSelectElement).value as AcousticContext['environment'];
      this.render();
    });
    host.querySelector<HTMLSelectElement>('#aud-mat')?.addEventListener('change', (e) => {
      this.acoustic.material = (e.target as HTMLSelectElement).value as AcousticContext['material'];
      this.render();
    });
    host.querySelector<HTMLInputElement>('#aud-dist')?.addEventListener('input', (e) => {
      this.acoustic.distanceMeters = Number((e.target as HTMLInputElement).value);
      this.render();
    });
    host.querySelector<HTMLInputElement>('#aud-occ')?.addEventListener('change', (e) => {
      this.acoustic.occluded = (e.target as HTMLInputElement).checked;
      this.render();
    });
    host.querySelector<HTMLInputElement>('#aud-sup')?.addEventListener('change', (e) => {
      this.acoustic.suppressed = (e.target as HTMLInputElement).checked;
      this.render();
    });

    host.querySelectorAll<HTMLButtonElement>('[data-play-ev]').forEach((b) => {
      b.addEventListener('click', async () => {
        const ev = b.dataset.playEv as WeaponAudioEvent;
        const mix = await this.sound.playEvent(weapon, ev, this.acoustic);
        this.lastAudioStatus = `Played ${weapon.name} [${ev}] — gain ${mix.gain}, LPF ${mix.lowPassHz} Hz, reverb ${mix.reverbWet}.`;
        this.render();
      });
    });
  }

  private renderQaAudit(host: HTMLElement): void {
    const audit = runBalanceAudit();
    host.innerHTML = `
      <div class="main-grid" style="grid-template-columns: 1fr 1fr;">
        <section class="card">
          <h2>Pareto Non-Dominance &amp; Balance Verification</h2>
          <p style="color:var(--muted)">
            Every weapon is audited across 11 combat dimensions (damage, accuracy, range, magazine, penetration, stability, fire rate, reload speed, recoil, gravity drop, weight) to guarantee <strong>no single "best gun"</strong> strictly dominates any peer in its category.
          </p>
          <table class="table">
            <tbody>
              <tr><th>Status</th><td style="color:${audit.passed ? 'var(--good)' : 'var(--bad)'};font-weight:700">${audit.passed ? 'PASSED (ZERO DOMINANCE VIOLATIONS)' : 'VIOLATIONS DETECTED'}</td></tr>
              <tr><th>Weapons Audited</th><td>${audit.totalWeapons} across ${audit.categoriesAudited} categories</td></tr>
              <tr><th>Strict Dominance Violations</th><td>${audit.dominanceViolations.length}</td></tr>
              <tr><th>Weapons Missing Pros/Cons</th><td>${audit.missingProsOrCons.length}</td></tr>
              <tr><th>Last 3D Viewport Telemetry</th><td>${this.telemetry.loadedModelPath || 'Open Armory tab'} (${this.telemetry.triangles} tris)</td></tr>
            </tbody>
          </table>
        </section>

        <section class="card">
          <h2>Category Breakdown &amp; Asset Coverage</h2>
          <table class="table">
            <thead><tr><th>Category</th><th>Count</th><th>Ammo Family</th></tr></thead>
            <tbody>
              ${WEAPON_CATEGORIES.map((c) => {
                const list = WEAPON_CATALOG.filter((w) => w.category === c);
                return `<tr><td>${c}</td><td>${list.length}</td><td>${list[0]?.gameStats.ammoType ?? '-'}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </section>
      </div>
    `;
  }

  private statBar(label: string, value: number, max: number, text: string): string {
    const pct = Math.max(2, Math.min(100, Math.round((value / max) * 100)));
    return `
      <div class="stat-row">
        <span>${label}</span>
        <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${pct}%"></div></div>
        <span class="stat-val">${text}</span>
      </div>
    `;
  }
}
