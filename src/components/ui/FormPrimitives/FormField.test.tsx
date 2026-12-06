import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField, FormInput, FormSelect, FormTextarea } from './index';

describe('FormField', () => {
  it('associe le libellé, le champ et le message d’erreur', () => {
    render(
      <FormField label="Nom" error="Le nom est obligatoire" required>
        <FormInput id="plot-name" value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText(/Nom/)).toHaveAttribute('id', 'plot-name');
    expect(screen.getByLabelText(/Nom/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/Nom/)).toHaveAttribute(
      'aria-describedby',
      'plot-name-error',
    );
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'plot-name-error');
  });

  it('génère un identifiant automatiquement quand aucun n’est fourni', () => {
    render(
      <FormField label="Email">
        <FormInput value="" onChange={() => undefined} />
      </FormField>,
    );

    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('id');
    expect(input.getAttribute('id')?.length).toBeGreaterThan(0);
  });

  it('conserve un identifiant fourni manuellement', () => {
    render(
      <FormField label="Téléphone">
        <FormInput id="phone-custom" value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText(/Téléphone/)).toHaveAttribute('id', 'phone-custom');
  });

  it('transmet required au champ HTML', () => {
    render(
      <FormField label="Champ requis" required>
        <FormInput value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText(/Champ requis/)).toHaveAttribute('required');
  });

  it('met aria-invalid="true" en présence d’une erreur', () => {
    render(
      <FormField label="Avec erreur" error="Champ invalide">
        <FormInput value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText(/Avec erreur/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('associe aria-describedby au message d’erreur', () => {
    render(
      <FormField label="Avec erreur" error="Message d’erreur">
        <FormInput id="err-input" value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.getByLabelText(/Avec erreur/)).toHaveAttribute(
      'aria-describedby',
      'err-input-error',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Message d’erreur');
  });

  it('affiche le message d’erreur dans un rôle alert', () => {
    render(
      <FormField label="Erreur" error="Ce champ est obligatoire">
        <FormInput value="" onChange={() => undefined} />
      </FormField>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeVisible();
    expect(alert).toHaveTextContent('Ce champ est obligatoire');
  });

  it('n’affiche pas de message d’erreur sans erreur', () => {
    render(
      <FormField label="Sans erreur">
        <FormInput value="" onChange={() => undefined} />
      </FormField>,
    );

    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('FormInput', () => {
  it('rend un input avec les attributs natifs conservés', () => {
    render(
      <FormInput id="native-test" type="email" placeholder="exemple@test.com" />
    );

    const input = document.getElementById('native-test') as HTMLInputElement;
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('placeholder', 'exemple@test.com');
    expect(input.getAttribute('id')).toBe('native-test');
  });

  it('applique w-full par défaut', () => {
    render(<FormInput value="" onChange={() => undefined} />);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.className).toContain('w-full');
  });

  it('remplace w-full par une largeur personnalisée via className', () => {
    render(<FormInput className="w-24" value="" onChange={() => undefined} />);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.className).not.toContain('w-full');
    expect(input.className).toContain('w-24');
  });

  it('conserve className personnalisée', () => {
    render(<FormInput className="mon-classe-custom" value="" onChange={() => undefined} />);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.className).toContain('mon-classe-custom');
  });

  it('applique l’état disabled avec attribut HTML', () => {
    render(
      <FormInput disabled value="" onChange={() => undefined} />,
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.className).toContain('opacity-50');
    expect(input.className).toContain('cursor-not-allowed');
    expect(input.className).toContain('bg-surface-hover');
  });

  it('applique l’état readonly sans curseur not-allowed', () => {
    render(
      <FormInput readOnly value="valeur" onChange={() => undefined} />,
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.readOnly).toBe(true);
    expect(input.className).toContain('bg-surface-hover');
    expect(input.className).not.toContain('cursor-not-allowed');
  });
});

describe('FormSelect', () => {
  it('rend un select avec attributs conservés', () => {
    render(
      <FormSelect id="select-test">
        <option value="a">Option A</option>
        <option value="b">Option B</option>
      </FormSelect>,
    );

    const select = document.getElementById('select-test') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.options.length).toBe(2);
  });

  it('applique w-full par défaut', () => {
    render(
      <FormSelect>
        <option value="a">A</option>
      </FormSelect>,
    );

    const select = document.querySelector('select') as HTMLSelectElement;
    expect(select.className).toContain('w-full');
  });

  it('remplace w-full par une largeur personnalisée', () => {
    render(
      <FormSelect className="w-32">
        <option value="a">A</option>
      </FormSelect>,
    );

    const select = document.querySelector('select') as HTMLSelectElement;
    expect(select.className).not.toContain('w-full');
    expect(select.className).toContain('w-32');
  });

  it('applique l’état disabled', () => {
    render(
      <FormSelect disabled>
        <option value="a">A</option>
      </FormSelect>,
    );

    const select = document.querySelector('select') as HTMLSelectElement;
    expect(select.disabled).toBe(true);
    expect(select.className).toContain('opacity-50');
  });
});

describe('FormTextarea', () => {
  it('rend une textarea avec attributs conservés', () => {
    render(
      <FormTextarea id="textarea-test" rows={4} placeholder="Saisir du texte" />
    );

    const textarea = document.getElementById('textarea-test') as HTMLTextAreaElement;
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '4');
    expect(textarea).toHaveAttribute('placeholder', 'Saisir du texte');
  });

  it('applique w-full par défaut', () => {
    render(
      <FormTextarea value="" onChange={() => undefined} />,
    );

    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.className).toContain('w-full');
  });

  it('applique l’état readonly', () => {
    render(
      <FormTextarea readOnly value="texte" onChange={() => undefined} />,
    );

    const textarea = document.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.readOnly).toBe(true);
    expect(textarea.className).toContain('bg-surface-hover');
    expect(textarea.className).not.toContain('cursor-not-allowed');
  });
});
