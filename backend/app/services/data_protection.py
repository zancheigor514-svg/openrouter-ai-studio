import re


def only_digits(value):
    return re.sub(r"\D", "", value)


def is_valid_cpf(value):
    cpf = only_digits(value)

    if len(cpf) != 11 or cpf == cpf[0] * 11:
        return False

    for position in (9, 10):
        total = sum(
            int(cpf[index]) * (position + 1 - index)
            for index in range(position)
        )

        digit = (total * 10) % 11
        digit = 0 if digit == 10 else digit

        if digit != int(cpf[position]):
            return False

    return True


def is_valid_cnpj(value):
    cnpj = only_digits(value)

    if len(cnpj) != 14 or cnpj == cnpj[0] * 14:
        return False

    weights = [
        [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
        [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
    ]

    for index, weight in enumerate(weights):
        total = sum(
            int(cnpj[position]) * weight[position]
            for position in range(len(weight))
        )

        remainder = total % 11
        digit = 0 if remainder < 2 else 11 - remainder

        if digit != int(cnpj[12 + index]):
            return False

    return True


def protect_sensitive_data(message):
    """
    Detecta e mascara dados sensíveis antes do envio à IA.

    Retorna:
    - texto protegido;
    - quantidade de ocorrências por categoria.
    """

    protected = message

    counts = {
        "cpf": 0,
        "cnpj": 0,
        "email": 0,
        "telefone": 0,
        "segredo": 0,
    }

    # 1. CPF
    cpf_pattern = re.compile(
        r"(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)"
    )

    def replace_cpf(match):
        if is_valid_cpf(match.group()):
            counts["cpf"] += 1
            return "[CPF_PROTEGIDO]"

        return match.group()

    protected = cpf_pattern.sub(replace_cpf, protected)

    # 2. CNPJ
    cnpj_pattern = re.compile(
        r"(?<!\d)\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}(?!\d)"
    )

    def replace_cnpj(match):
        if is_valid_cnpj(match.group()):
            counts["cnpj"] += 1
            return "[CNPJ_PROTEGIDO]"

        return match.group()

    protected = cnpj_pattern.sub(replace_cnpj, protected)

    # 3. E-mail
    email_pattern = re.compile(
        r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
        re.IGNORECASE
    )

    def replace_email(match):
        counts["email"] += 1
        return "[EMAIL_PROTEGIDO]"

    protected = email_pattern.sub(replace_email, protected)

    # 4. Telefone brasileiro
    phone_pattern = re.compile(
        r"(?<!\d)(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?9?\d{4}[-\s]?\d{4}(?!\d)"
    )

    def replace_phone(match):
        digits = only_digits(match.group())

        if len(digits) in (10, 11, 12, 13):
            counts["telefone"] += 1
            return "[TELEFONE_PROTEGIDO]"

        return match.group()

    protected = phone_pattern.sub(replace_phone, protected)

    # 5. Senhas, tokens e chaves informadas como pares nome/valor
    secret_pattern = re.compile(
        r"""(?i)\b(password|senha|api[_-]?key|access[_-]?token|secret)\b"""
        r"""\s*[:=]\s*["']?([^\s,"']{6,})"""
    )

    def replace_secret(match):
        counts["segredo"] += 1
        return f"{match.group(1)}=[SEGREDO_PROTEGIDO]"

    protected = secret_pattern.sub(replace_secret, protected)

    return {
        "protected_text": protected,
        "detected": counts,
        "total_detected": sum(counts.values()),
    }