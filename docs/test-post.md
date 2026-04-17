# Test Post: All Common Markdown Features

## Headings

# H1
## H2
### H3
#### H4
##### H5
###### H6

## Text Formatting

**Bold text**  
*Italic text*  
***Bold and italic text***  
~~Strikethrough text~~  
`Inline code`

## Lists

### Unordered List
- Item 1
- Item 2
  - Subitem 2.1
  - Subitem 2.2
- Item 3

### Ordered List
1. First item
2. Second item
   1. Subitem 2.1
   2. Subitem 2.2
3. Third item

### Task List
- [x] Completed task
- [ ] Incomplete task
- [ ] Another incomplete task

## Links and Images

[Visit GitHub](https://github.com)  
![Markdown Logo](https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Markdown-mark.svg/208px-Markdown-mark.svg.png)

## Blockquotes

> This is a blockquote
> 
> This is another paragraph in the same blockquote
> > Nested blockquote

## Code Blocks

### Inline Code
Use `console.log()` to print to the console.

### Fenced Code Block
```javascript
function greet(name) {
  return `Hello, ${name}!`;
}

console.log(greet('World'));
```

### Syntax Highlighting
```python
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))
```

## Tables

| Header 1 | Header 2 | Header 3 |
|----------|----------|----------|
| Row 1, Col 1 | Row 1, Col 2 | Row 1, Col 3 |
| Row 2, Col 1 | Row 2, Col 2 | Row 2, Col 3 |
| Row 3, Col 1 | Row 3, Col 2 | Row 3, Col 3 |

## Horizontal Rule

---

***

___

## Footnotes

Here's a sentence with a footnote[^1].

[^1]: This is the footnote text.

## Definition Lists

Term 1
: Definition 1

Term 2
: Definition 2
: Definition 3
