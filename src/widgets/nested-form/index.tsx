import './index.scss';
import { Icon, NavigationProvider, useGrist, useNavigation, WidgetSettings } from '@lib';
import type { NestedFormWidgetConfig, ScreenConfig } from './config/types';
import { isValidConfig, validateConfig } from './config/validateConfig';
import { FormScreen } from './FormScreen/FormScreen';
import type { SubFormProps } from './FormScreen/FormScreen';
import { SectionContent } from './sections/SectionContent';

// ── Settings ──────────────────────────────────────────────────────────────────

const SETTINGS_TITLE = 'Configuration du formulaire';

const SETTINGS_PLACEHOLDER = JSON.stringify(
  {
    initialScreen: 'MyForm',
    screens: {
      MyForm: {
        mode: 'currentRecord',
        table: 'MyTable',
        titleColId: 'Nom',
        titleDefault: 'Nouveau',
        titlePlaceholder: 'Titre...',
        fields: [{ colId: 'Champ1', icon: 'label', label: 'Champ 1' }],
      },
    },
  } satisfies NestedFormWidgetConfig,
  null,
  2,
);

// ── Screens ───────────────────────────────────────────────────────────────────

/** Every open screen stays mounted, so going back finds the previous one as it was left. */
function Screens({ screens }: { screens: Record<string, ScreenConfig> }) {
  const { stack } = useNavigation();
  return stack.map((entry, index) => {
    const config = screens[entry.screen];
    const isActive = index === stack.length - 1;
    return (
      <div key={`${entry.screen}-${index}`} hidden={!isActive}>
        <FormScreen config={config} isActive={isActive} subForm={entry.props as SubFormProps | undefined}>
          {(record) => config.sections?.map((section, i) => (
            <SectionContent key={i} section={section} record={record} />
          ))}
        </FormScreen>
      </div>
    );
  });
}

// ── Widget ────────────────────────────────────────────────────────────────────

export function NestedFormWidget() {
  const { widgetOptions, optionsLoaded, isConfiguringWidget, setIsConfiguringWidget } = useGrist();

  // Without this, the message below flashes on every load
  if (!optionsLoaded) return null;

  if (isConfiguringWidget) {
    return (
      <WidgetSettings
        title={SETTINGS_TITLE}
        placeholder={SETTINGS_PLACEHOLDER}
        validate={validateConfig}
        onDone={() => setIsConfiguringWidget(false)}
      />
    );
  }

  if (!isValidConfig(widgetOptions)) {
    return (
      <div className="empty-state">
        <Icon name="settings" className="empty-state__icon" />
        <p className="empty-state__text">
          {widgetOptions
            ? `Configuration invalide. ${validateConfig(widgetOptions)}`
            : 'Configurez ce widget pour commencer'}
        </p>
      </div>
    );
  }

  return (
    <NavigationProvider initialScreen={widgetOptions.initialScreen}>
      <Screens screens={widgetOptions.screens} />
    </NavigationProvider>
  );
}
