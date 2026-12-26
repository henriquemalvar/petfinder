const SEED_WHATSAPP_LINK = 'a[href*="wa.me/5511999999999"]';

describe("Privacidade do telefone no anúncio", () => {
  it("esconde o WhatsApp do perfil e permite mostrá-lo depois", () => {
    cy.visit("/login?redirect=%2Fpost");
    cy.get("#email").type("joao@email.com");
    cy.get("#password").type("123456");
    cy.contains("button", /^Entrar$/).click();
    cy.location("pathname").should("eq", "/post");

    cy.contains("button", "Próximo passo").click();
    cy.get("#name").type("Bolota");
    cy.get("#type").clear().type("Cachorro");
    cy.get("#breed").type("Vira-lata");
    cy.get("#age").type("2 anos");
    cy.get("#description").type("Cachorro dócil de porte médio");
    cy.contains("button", "Próximo passo").click();
    cy.contains("button", "Próximo passo").click();
    cy.get("#location").type("Savassi");
    cy.contains("button", "Próximo passo").click();
    cy.contains("label", "Compartilhar meu telefone").find("input").uncheck();

    cy.intercept("POST", "/api/announcements").as("publicar");
    cy.contains("button", "Publicar anúncio").click();
    cy.wait("@publicar").then(({ response }) => {
      expect(response?.statusCode).to.eq(201);
      cy.visit(`/pets/${response?.body.id}`);
    });

    cy.contains("a", "Contatar dono").should("have.attr", "href").and("contain", "instagram.com");
    cy.get(SEED_WHATSAPP_LINK).should("not.exist");

    cy.contains("button", "Editar anúncio").click();
    cy.contains("label", "Mostrar meu WhatsApp").find("input").should("not.be.checked").check();
    cy.contains('[role="dialog"] button', "Salvar").click();
    cy.get(SEED_WHATSAPP_LINK).should("be.visible");
  });
});
