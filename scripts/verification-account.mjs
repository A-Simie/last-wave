import { existsSync } from 'node:fs';

import { Client } from '@colyseus/sdk';

import { OnlineAccount } from '../src/networking/OnlineAccount.ts';

if (existsSync('.env')) process.loadEnvFile('.env');

export const verificationCredentials = (slot = 'A') => {
    const email = process.env[`SUPABASE_TEST_EMAIL_${slot}`];
    const password = process.env[`SUPABASE_TEST_PASSWORD_${slot}`];
    if (!email || !password) throw new Error(`Set SUPABASE_TEST_EMAIL_${slot} and SUPABASE_TEST_PASSWORD_${slot}.`);
    return { email, password };
};

export const verificationAccount = async (slot) => {
    const values = new Map();
    const account = new OnlineAccount({
        url: process.env.VITE_SUPABASE_URL,
        publicKey: process.env.VITE_SUPABASE_ANON_KEY,
        storage: {
            getItem: (key) => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, value),
            removeItem: (key) => values.delete(key)
        }
    });
    await account.login(verificationCredentials(slot));
    return account;
};

export const verificationWardClient = async (endpoint, slot) => {
    const account = await verificationAccount(slot);
    const { accessToken } = await account.wardCredentials();
    const origin = process.env.WARD_ORIGIN;
    return new Client(endpoint, {
        headers: { Authorization: `Bearer ${accessToken}`, ...(origin && { Origin: origin }) }
    });
};

export const forestSignInExpression = () => {
    const { email, password } = verificationCredentials();
    return `document.querySelector('#forest-username').value=${JSON.stringify(email)};
        document.querySelector('#forest-password').value=${JSON.stringify(password)};true`;
};

export const checkpointKeyExpression = `('last-wave.checkpoint:'+encodeURIComponent(JSON.parse(sessionStorage.getItem('last-wave.account-session.v1')).user.id))`;

export const checkpointFixtureFetch = `{
    const request = window.fetch.bind(window);
    window.fetch = (input, options) => {
        const path = new URL(input instanceof Request ? input.url : input, location.href).pathname;
        if (path === '/rest/v1/player_checkpoints' || path === '/rest/v1/rpc/save_player_checkpoint' || path === '/rest/v1/rpc/delete_player_checkpoint') {
            return Promise.reject(new TypeError('Browser checkpoint fixture uses an isolated local slot.'));
        }
        return request(input, options);
    };
}`;
