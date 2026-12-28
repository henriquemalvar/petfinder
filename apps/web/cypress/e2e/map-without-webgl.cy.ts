const ZOOM_ANIMATION_MS = 1000;

function disableWebGl(win: Cypress.AUTWindow) {
  const original = win.HTMLCanvasElement.prototype.getContext;
  win.HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    type: string,
    ...rest: unknown[]
  ) {
    if (type.startsWith("webgl")) return null;
    return Reflect.apply(original, this, [type, ...rest]);
  } as typeof original;
}

const NOTICE = "Não foi possível desenhar as ruas do mapa";
const PIN = ".pet-map-marker-wrap";

describe("mapa em navegador sem WebGL", () => {
  afterEach(() => {
    cy.contains("Algo deu errado").should("not.exist");
  });

  it("mantém a home com os pinos e sem aviso sobre o mapa decorativo", () => {
    cy.visit("/", { onBeforeLoad: disableWebGl });
    cy.contains("Reunindo famílias");
    cy.get(PIN);
    cy.contains(NOTICE).should("not.exist");
  });

  it("mantém a página de um pet com o pino e o aviso", () => {
    cy.request(`${Cypress.env("apiUrl")}/api/posts`).then(({ body }) => {
      const post = body.posts.find(
        (item: { pet: { latitude: number | null } }) => item.pet.latitude !== null,
      );
      cy.visit(`/pets/${post.id}`, { onBeforeLoad: disableWebGl });
      cy.contains(post.pet.name);
      cy.get(PIN);
      cy.contains(NOTICE);
    });
  });

  it("mantém o mapa com pinos e aviso e permite sair da página", () => {
    cy.visit("/map", { onBeforeLoad: disableWebGl });
    cy.contains(NOTICE);
    cy.get(PIN);
    cy.wait(ZOOM_ANIMATION_MS);
    cy.contains("a", "Buscar pets").click();
    cy.contains("Pets disponíveis");
  });
});
