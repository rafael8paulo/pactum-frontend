import { test, expect } from '@playwright/test';
import { LancamentosPage } from './pages/LancamentosPage';
import { cadastrarELogar } from './support/session';
import { uniqueText } from './support/unique';

// Usuário próprio e vazio: os totais do mês precisam ser exatos.
test.use({ storageState: { cookies: [], origins: [] } });

test('totais do resumo refletem receita e despesa criadas', async ({ page }) => {
  await cadastrarELogar(page, 'Usuário Resumo');

  const lancamentos = new LancamentosPage(page);
  await lancamentos.goto('receita');
  await lancamentos.criar('receita', uniqueText('Salário'), '1000,00');
  await lancamentos.goto('despesa');
  await lancamentos.criar('despesa', uniqueText('Aluguel'), '250,00');

  await page.goto('/inicio');

  const resumo = page.getByRole('region', { name: 'Resumo do mês' });

  await expect(resumo).toContainText(/Para onde vai a receita de R\$\s*1\.000,00/);
  await expect(resumo).toContainText('25% comprometido');
  await expect(resumo.getByText(/R\$\s*250,00/)).toBeVisible();
  // Sem meta, o saldo inteiro está livre: aparece no destaque e na legenda.
  await expect(resumo.getByText(/R\$\s*750,00/)).toHaveCount(2);
  await expect(resumo.getByRole('link', { name: 'Definir meta' })).toBeVisible();
});
