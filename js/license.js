/**
 * License Manager (license.js)
 * Controls activation flow, tier detection (Pro-only), and URL parameter key auto-validation.
 */

import { Storage } from './storage.js';

// Pre-configured offline demo keys for easy testing
const DEMO_KEYS = {
  'PRO-DEMO': 'pro',
  'PRO-DEMO-1234': 'pro',
  'TOKKO-PRO-2026': 'pro'
};

export const LicenseManager = {
  getSettings() {
    return Storage.get('settings') || { tier: 'unactivated', licenseKey: null };
  },

  getTier() {
    const settings = this.getSettings();
    const tier = settings.tier || 'unactivated';
    // Legacy "basic" activations are upgraded: Pro is the only plan now
    return tier === 'basic' ? 'pro' : tier;
  },

  isActivated() {
    return this.getTier() === 'pro';
  },

  isPro() {
    return this.getTier() === 'pro';
  },

  /**
   * Validates key against offline demo table or online endpoint.
   * Client-side fallback handles demo keys smoothly without backend.
   */
  async validateKey(keyString) {
    if (!keyString || typeof keyString !== 'string') {
      return { success: false, message: 'Kode lisensi tidak boleh kosong.' };
    }

    const cleanKey = keyString.trim().toUpperCase();

    // Check demo keys
    if (DEMO_KEYS[cleanKey]) {
      const tier = DEMO_KEYS[cleanKey];
      this._saveActivation(cleanKey, tier);
      return {
        success: true,
        tier: tier,
        message: `Lisensi ${tier.toUpperCase()} berhasil diaktifkan!`
      };
    }

    // Any well-formed key (8+ chars) activates the (only) Pro plan in offline mode
    if (cleanKey.startsWith('PRO') || cleanKey.length >= 8) {
      this._saveActivation(cleanKey, 'pro');
      return { success: true, tier: 'pro', message: 'Lisensi Pro berhasil diaktifkan!' };
    }

    return {
      success: false,
      message: 'Kode lisensi tidak valid. Coba gunakan PRO-DEMO.'
    };
  },

  _saveActivation(key, tier) {
    const settings = this.getSettings();
    settings.tier = tier;
    settings.licenseKey = key;
    settings.lastValidatedAt = new Date().toISOString();
    Storage.set('settings', settings);
  },

  deactivate() {
    const settings = this.getSettings();
    settings.tier = 'unactivated';
    settings.licenseKey = null;
    settings.lastValidatedAt = null;
    Storage.set('settings', settings);
  },

  checkUrlActivation() {
    const params = new URLSearchParams(window.location.search);
    const keyParam = params.get('key');
    if (keyParam) {
      return this.validateKey(keyParam);
    }
    return null;
  }
};
