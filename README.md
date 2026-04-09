# Mergado Onboarding App

React (Vite + TypeScript) aplikace pro onboarding zaměstnanců ve společnosti Mergado.

## Spuštění

```bash
npm install
npm run dev
```

## Konfigurace

1. Otevřete aplikaci → přejděte na `/setup`
2. Zadejte GitHub owner, repo, branch a Personal Access Token
3. Nastavte administrátorský PIN
4. Uložte a přihlaste se

## GitHub repozitář

Aplikace ukládá data do dvou souborů v nastaveném GitHub repozitáři:
- `data/checklists.json`
- `data/employees.json`

## Produkční build

```bash
npm run build
npm run deploy  # Deploy na GitHub Pages
```

## Prostředí

Zkopírujte `.env.example` do `.env.local` a nastavte:
```
VITE_ADMIN_PIN=váš_pin
```
