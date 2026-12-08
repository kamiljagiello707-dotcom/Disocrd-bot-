// Rejestr komend i komponentów (przyciski, menu, modale) wszystkich funkcji.

const COMPONENT_TYPES = { buttons: 'button', selectMenus: 'select', modals: 'modal' };

class Registry {
  commands = new Map();
  components = new Map();
  features = new Map();

  addCommand(command, ctx) {
    const json = typeof command.data.toJSON === 'function' ? command.data.toJSON() : command.data;
    if (this.commands.has(json.name)) throw new Error(`Komenda "${json.name}" jest zarejestrowana dwa razy.`);
    this.commands.set(json.name, { command, ctx });
  }

  addFeature(feature, ctx) {
    this.features.set(feature.name, { feature, ctx });
    for (const command of feature.commands) this.addCommand(command, ctx);
    for (const [key, type] of Object.entries(COMPONENT_TYPES)) {
      for (const handler of feature[key]) {
        if (!handler.id || typeof handler.execute !== 'function') {
          throw new Error(`Funkcja "${feature.name}": każdy element "${key}" wymaga pól id i execute.`);
        }
        const id = `${type}:${feature.name}:${handler.id}`;
        if (this.components.has(id)) throw new Error(`Zduplikowany komponent ${id}`);
        this.components.set(id, { handler, ctx });
      }
    }
  }

  getCommand(name) {
    return this.commands.get(name) ?? null;
  }

  getComponent(type, feature, id) {
    return this.components.get(`${type}:${feature}:${id}`) ?? null;
  }
}

module.exports = { Registry };
