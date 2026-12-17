// Плагін Oxlint (jsPlugins, ADR-028): поля класів api, mappers, services, stores і viewmodels —
// `readonly`, тож переприсвоїти поле поза конструктором не дасть TypeScript, а стан класу живе
// лише в незмінних знімках Zustand, які бачить React Compiler (ADR-004). Виняток — `#private`
// поля для службових значень, яких рендер не читає (відписка, керування service worker).
// Типи — мінімальні: Oxlint не експортує типів API плагінів.

interface ClassMember {
  type: string;
  readonly?: boolean;
  declare?: boolean;
  kind?: string;
  key?: { type: string };
}

interface RuleContext {
  report: (descriptor: { node: ClassMember; message: string }) => void;
}

interface Visitor {
  PropertyDefinition: (node: ClassMember) => void;
  AccessorProperty: (node: ClassMember) => void;
  MethodDefinition: (node: ClassMember) => void;
}

const message =
  "Поле класу має бути readonly: стан — лише в Zustand (`state`), залежності — з конструктора; змінне — лише службове `#private` поле, якого не читає рендер (CLAUDE.md, «Шари модуля»; ADR-028).";

const readonlyClassFields = {
  meta: { type: "problem" },
  create(context: RuleContext): Visitor {
    const checkField = (node: ClassMember): void => {
      if (!node.readonly && !node.declare && node.key?.type !== "PrivateIdentifier") {
        context.report({ node, message });
      }
    };
    return {
      PropertyDefinition: checkField,
      AccessorProperty: checkField,
      MethodDefinition(node: ClassMember): void {
        if (node.kind === "set") {
          context.report({ node, message: `Сетер змінює стан класу. ${message}` });
        }
      },
    };
  },
};

export default {
  meta: { name: "layers" },
  rules: { "readonly-class-fields": readonlyClassFields },
};
