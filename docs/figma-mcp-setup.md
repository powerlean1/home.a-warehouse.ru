# Подключение Figma MCP в Cursor

Figma MCP даёт агенту доступ к дизайну: компоненты, переменные, вёрстку, FigJam и генерацию кода из фреймов.

Перед настройкой в Cursor убедитесь, что MCP включён в Figma: **Dev Mode** → правая панель **MCP** → статус **Enabled**.

---

## Способ 1 — через плагин (рекомендуется)

В чате агента Cursor введите:

```
/add-plugin figma
```

Плагин автоматически добавит MCP-сервер, skills и правила для работы с дизайном.

---

## Способ 2 — одним кликом из Figma

1. В Figma откройте **Dev Mode** → панель **MCP** → ссылку с инструкциями.
2. В окне **Add Figma to your agentic coding tool** выберите **Cursor** слева.
3. Нажмите **+ Add** рядом с иконкой Cursor.

Cursor откроется и предложит установить MCP-сервер.

---

## Способ 3 — вручную в настройках Cursor

1. **Cursor → Settings → Cursor Settings**
2. **Tools & MCP**
3. Под **MCP Tools** нажмите **+** (добавить custom MCP server)
4. Вставьте конфигурацию:

```json
{
  "mcpServers": {
    "figma": {
      "url": "https://mcp.figma.com/mcp"
    }
  }
}
```

5. Сохраните файл.
6. Нажмите **Connect** рядом с Figma и пройдите OAuth (**Allow access**).

---

## Проверка

1. В **Tools & MCP** у сервера Figma должен быть зелёный статус.
2. В чате агента вставьте ссылку на фрейм/слой в Figma и попросите реализовать дизайн.
3. Агент сможет читать контекст дизайна и генерировать код.

---

## Если не подключается (красный статус)

1. Удалите сервер, перезапустите Cursor и настройте заново через `/add-plugin figma`.
2. Проверьте URL — без лишних пробелов: `https://mcp.figma.com/mcp`.
3. Если remote-сервер не работает, используйте **desktop-версию** (нужно Figma Desktop):
   - В Figma: **Dev Mode** → включить MCP → скопировать URL.
   - В Cursor добавить:

```json
{
  "mcpServers": {
    "figma-desktop": {
      "url": "http://127.0.0.1:3845/mcp"
    }
  }
}
```

---

## Полезные ссылки

- [Cursor and Figma: Set up the MCP server](https://help.figma.com/hc/en-us/articles/39889260656407-Cursor-and-Figma-Set-up-the-MCP-server)
- [Figma MCP — remote server installation](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/)
