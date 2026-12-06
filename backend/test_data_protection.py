from app.services.data_protection import protect_sensitive_data

mensagem = """
Meu CPF é 529.982.247-25.
Meu e-mail é maria@email.com.
Meu telefone é (11) 99999-9999.
Minha senha é password=MinhaSenha123.
"""

resultado = protect_sensitive_data(mensagem)

print("TEXTO PROTEGIDO:")
print(resultado["protected_text"])

print("\nDADOS IDENTIFICADOS:")
print(resultado["detected"])

print("\nTOTAL:")
print(resultado["total_detected"])

assert resultado["detected"]["cpf"] == 1
assert resultado["detected"]["email"] == 1
assert resultado["detected"]["telefone"] == 1
assert resultado["detected"]["segredo"] == 1

assert "529.982.247-25" not in resultado["protected_text"]
assert "maria@email.com" not in resultado["protected_text"]

print("\nTESTE CONCLUÍDO COM SUCESSO!")