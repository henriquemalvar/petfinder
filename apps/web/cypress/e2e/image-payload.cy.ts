const ONE_PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("Salvar sem trocar a foto", () => {
  beforeEach(() => {
    cy.visit("/login?redirect=%2Fprofile");
    cy.get("#email").type("joao@email.com");
    cy.get("#password").type("123456");
    cy.contains("button", /^Entrar$/).click();
    cy.location("pathname").should("eq", "/profile");
  });

  it("não reenvia a foto do pet ao editar o anúncio", () => {
    cy.intercept("PUT", "/api/pets/*").as("salvarPet");
    cy.get('[aria-label="Ações do anúncio"]').first().click();
    cy.contains('[role="menuitem"]', "Editar").click();
    cy.get("#edit-name").clear().type("Rex");
    cy.contains('[role="dialog"] button', "Salvar").click();
    cy.wait("@salvarPet").then(({ request, response }) => {
      expect(request.body).to.not.have.property("image");
      expect(response?.statusCode).to.eq(200);
      expect(response?.body.image).to.be.a("string");
    });
  });

  it("envia o avatar só no salvamento em que ele foi trocado", () => {
    const uploadedUrl = "https://res.cloudinary.com/demo/image/upload/petfinder/avatar.png";
    cy.intercept("POST", "/api/uploads", { statusCode: 201, body: { url: uploadedUrl } }).as("enviarFoto");
    cy.intercept("PUT", "/api/users/*").as("salvarPerfil");

    cy.get("#avatar-upload").selectFile(
      {
        contents: Cypress.Buffer.from(ONE_PIXEL_PNG, "base64"),
        fileName: "avatar.png",
        mimeType: "image/png",
      },
      { force: true },
    );
    cy.wait("@enviarFoto");
    cy.contains("button", "Salvar").should("be.enabled").click();
    cy.wait("@salvarPerfil").its("request.body.avatar").should("eq", uploadedUrl);

    cy.contains("button", "Salvar").should("be.enabled").click();
    cy.wait("@salvarPerfil").then(({ request, response }) => {
      expect(request.body).to.not.have.property("avatar");
      expect(response?.body.avatar).to.eq(uploadedUrl);
    });
  });
});
