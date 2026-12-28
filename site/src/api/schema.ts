/** TypeDoc's JSON, typed only as far as the reference reads it. */
export interface Part {
  kind: string;
  text: string;
  /** An inline tag's name: `@link`, `@linkcode` or `@linkplain`. */
  tag?: string;
  /** A `{@link}`'s target: a reflection's id, or a URL. */
  target?: number | string;
}
export interface Comment {
  summary?: Part[];
  blockTags?: { tag: string; content: Part[] }[];
}
export interface Type {
  type: string;
  name?: string;
  value?: unknown;
  types?: Type[];
  elements?: Type[];
  elementType?: Type;
  target?: Type | number | { qualifiedName?: string };
  queryType?: Type;
  typeArguments?: Type[];
  refersToTypeParameter?: boolean;
  operator?: string;
  declaration?: Node;
  objectType?: Type;
  indexType?: Type;
  element?: Type;
  isOptional?: boolean;
  parameter?: string;
  parameterType?: Type;
  templateType?: Type;
  readonlyModifier?: string;
  optionalModifier?: string;
  nameType?: Type;
  checkType?: Type;
  extendsType?: Type;
  trueType?: Type;
  falseType?: Type;
  /** An `infer` name's constraint. */
  constraint?: Type;
  head?: string;
  tail?: [Type, string][];
  asserts?: boolean;
  targetType?: Type;
}
export interface TypeParam {
  name: string;
  type?: Type;
  default?: Type;
  flags?: { isConst?: boolean; isIn?: boolean; isOut?: boolean };
}
export interface Param {
  name: string;
  type?: Type;
  comment?: Comment;
  flags?: { isOptional?: boolean; isRest?: boolean };
  defaultValue?: string;
}
export interface Signature {
  name: string;
  comment?: Comment;
  parameters?: Param[];
  type?: Type;
  typeParameters?: TypeParam[];
  flags?: { isReadonly?: boolean; isAbstract?: boolean };
}
export interface Node {
  id: number;
  name: string;
  kind: number;
  flags?: { isOptional?: boolean; isReadonly?: boolean };
  comment?: Comment;
  children?: Node[];
  signatures?: Signature[];
  indexSignatures?: Signature[];
  getSignature?: Signature;
  setSignature?: Signature;
  type?: Type;
  typeParameters?: TypeParam[];
  extendedTypes?: Type[];
  /** The member this one copies from a base type, by id. */
  inheritedFrom?: { target?: number };
}

export const KIND: Record<number, string> = {
  32: 'const',
  64: 'function',
  128: 'class',
  256: 'interface',
  1024: 'property',
  2048: 'method',
  262144: 'accessor',
  2097152: 'type',
};

export const CONSTRUCTOR = 512;
