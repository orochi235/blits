export function wgslTokens(src: string): RegExpMatchArray[] {
  // Match whole numeric literals before looking for identifiers, including hex exponents and suffixes.
  const token =
    /0[xX](?:(?:[0-9a-fA-F]+\.[0-9a-fA-F]*|\.[0-9a-fA-F]+)(?:[pP][+-]?[0-9]+[fh]?)?|[0-9a-fA-F]+(?:[pP][+-]?[0-9]+[fh]?|[iu]?))|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?[fhiu]?|[_\p{XID_Start}][_\p{XID_Continue}]*|\S/gu;
  return [...src.matchAll(token)];
}

/** Blanks comments without changing token boundaries or source line numbers. */
export function withoutComments(src: string): string {
  const starts = /\/\/[^\r\n]*|\/\*/g;
  const blocks = /\/\*|\*\//g;
  let result = '';
  let from = 0;
  for (let start = starts.exec(src); start !== null; start = starts.exec(src)) {
    let end = start.index + start[0].length;
    let open = false;
    if (start[0] === '/*') {
      let depth = 1;
      blocks.lastIndex = end;
      while (depth > 0) {
        const block = blocks.exec(src);
        if (block === null) break;
        depth += block[0] === '/*' ? 1 : -1;
      }
      open = depth > 0;
      end = open ? src.length : blocks.lastIndex;
    }
    result += src.slice(from, start.index);
    if (open) result += '/*';
    result += src.slice(start.index + (open ? 2 : 0), end).replace(/[^\r\n]/g, ' ');
    from = end;
    starts.lastIndex = end;
  }
  return result + src.slice(from);
}

const template =
  /^(array|atomic|binding_array|bitcast|ptr|vec[234]|mat[234]x[234]|texture_(?:1d|2d|2d_array|3d|cube|cube_array|multisampled_2d|storage_1d|storage_2d|storage_2d_array|storage_3d|depth_2d|depth_2d_array|depth_cube|depth_cube_array|depth_multisampled_2d|external))$/;

/** The arguments from `(` at `open` to its closing `)`, ignoring an optional trailing comma. */
export function callArgs(src: string, open: number): { args: string[]; end: number } {
  const args: string[] = [];
  const closes = [')'];
  const tokens = /[_\p{XID_Start}][_\p{XID_Continue}]*|\S/gu;
  let from = open + 1;
  let previous = '';
  tokens.lastIndex = from;
  for (let match = tokens.exec(src); match !== null; match = tokens.exec(src)) {
    const token = match[0];
    if (token === '(') closes.push(')');
    else if (token === '[') closes.push(']');
    else if (token === '<' && template.test(previous)) closes.push('>');
    else if (token === closes.at(-1)) {
      closes.pop();
      if (closes.length === 0) {
        const last = src.slice(from, match.index).trim();
        if (last !== '') args.push(last);
        return { args, end: tokens.lastIndex };
      }
    } else if (token === ',' && closes.length === 1) {
      args.push(src.slice(from, match.index).trim());
      from = tokens.lastIndex;
    }
    previous = token;
  }
  throw new Error('blits: a table call in the WGSL has no closing parenthesis');
}

/** Prefixes runner inputs and outputs without changing fields on an author's own structs. */
export function prefixed(wgsl: string, params = 'params_'): string {
  return wgsl.replace(
    /(?<![\p{XID_Continue}]|\.\s*)(out|subject|params)\s*\.\s*([_\p{XID_Start}][_\p{XID_Continue}]*)/gu,
    (_, owner: string, field: string) => {
      if (owner === 'out') return `out.o_${field}`;
      if (owner === 'subject') return `subject.s_${field}`;
      return params + field;
    },
  );
}
